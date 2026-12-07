using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Wic = System.Windows.Media.Imaging;

internal sealed class WallpaperChoice
{
    public string File { get; set; }
    public string Name { get; set; }
    public string Tone { get; set; }
    public bool Removed { get; set; }
    public double X { get; set; }
    public double Y { get; set; }
    public double Zoom { get; set; }

    public WallpaperChoice()
    {
        ResetCrop();
    }

    public void ResetCrop()
    {
        X = 1;
        Y = 0.5;
        Zoom = 1;
    }

    public void ResetToDefault()
    {
        File = null;
        Name = null;
        Tone = null;
        Removed = false;
        ResetCrop();
    }

    public WallpaperChoice Clone()
    {
        return new WallpaperChoice {
            File = File,
            Name = Name,
            Tone = Tone,
            Removed = Removed,
            X = X,
            Y = Y,
            Zoom = Zoom
        };
    }

    public bool IsDefault()
    {
        return !Removed && string.IsNullOrEmpty(File) && string.IsNullOrEmpty(Name) &&
            string.IsNullOrEmpty(Tone) && Math.Abs(X - 1) < 0.0001 &&
            Math.Abs(Y - 0.5) < 0.0001 && Math.Abs(Zoom - 1) < 0.0001;
    }
}

internal sealed class WallpaperPreset
{
    public string Id { get; set; }
    public string Zh { get; set; }
    public string En { get; set; }
    public string Tone { get; set; }
    public string File { get; set; }

    public string DefaultName(bool chinese)
    {
        return chinese ? (Zh ?? En ?? Id) : (En ?? Zh ?? Id);
    }
}

internal sealed class WallpaperEditor : Form
{
    private const int MaxBytes = 12 * 1024 * 1024;
    private const int MaxNameLength = 32;
    private static readonly string[] SupportedExtensions = new[] { ".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp" };

    private readonly bool chinese;
    private readonly ZipArchive stock;
    private readonly List<WallpaperPreset> presets = new List<WallpaperPreset>();
    private readonly List<WallpaperSlotCard> slotCards = new List<WallpaperSlotCard>();
    private readonly ToolTip tips = new ToolTip();

    private readonly WallpaperPreview preview = new WallpaperPreview();
    private readonly StarSlider zoomSlider = new StarSlider { Minimum = 100, Maximum = 400 };
    private readonly Label zoomValueLabel = new Label();
    private readonly StarButton zoomMinusBtn = new StarButton();
    private readonly StarButton zoomPlusBtn = new StarButton();
    private readonly StarButton resetCropBtn = new StarButton();

    private readonly StarBadge activeCountPill = new StarBadge();
    private readonly StarButton batchImportBtn = new StarButton();
    private readonly StarButton restoreAllBtn = new StarButton();
    private readonly StarButton closeBtn = new StarButton();

    private readonly Label inspectorSlotTitle = new Label();
    private readonly StarBadge inspectorStatusBadge = new StarBadge();
    private readonly StarTextBox nameBox = new StarTextBox { MaxLength = MaxNameLength };
    private readonly SegmentedToggle toneToggle = new SegmentedToggle();
    private readonly Label sourceText = new Label();
    private readonly StarButton chooseImageBtn = new StarButton();
    private readonly StarButton restoreSlotBtn = new StarButton();
    private readonly StarButton clearSlotBtn = new StarButton();

    private readonly Label footerStatus = new Label();
    private readonly StarButton cancelBtn = new StarButton();
    private readonly StarButton applyBtn = new StarButton();

    private Icon appIcon;
    private int selectedIndex;
    private bool syncing;
    private string lastFolder;

    public Dictionary<string, WallpaperChoice> Choices { get; private set; }

    private string T(string en, string zhText) { return chinese ? zhText : en; }

    private string ImageFilter
    {
        get { return T("Images", "图片文件") + " (*.jpg;*.jpeg;*.png;*.webp;*.gif;*.bmp)|*.jpg;*.jpeg;*.png;*.webp;*.gif;*.bmp"; }
    }

    internal static Dictionary<string, WallpaperChoice> ReadInstalled(string directory)
    {
        var result = new Dictionary<string, WallpaperChoice>();
        try
        {
            string manifest = Path.Combine(directory, "wallpapers.json");
            if (!File.Exists(manifest)) return result;
            var loaded = new JavaScriptSerializer().Deserialize<Dictionary<string, WallpaperChoice>>(File.ReadAllText(manifest, Encoding.UTF8));
            if (loaded == null) return result;
            foreach (var pair in loaded)
            {
                if (pair.Value == null) continue;
                WallpaperChoice choice = pair.Value.Clone();
                if (!choice.Removed && !string.IsNullOrEmpty(choice.File))
                    choice.File = Path.GetFullPath(Path.Combine(directory, choice.File));
                if (!string.IsNullOrEmpty(choice.Name)) choice.Name = choice.Name.Trim();
                if (string.IsNullOrEmpty(choice.Name)) choice.Name = null;
                result[pair.Key] = choice;
            }
        }
        catch (Exception ex)
        {
            System.Diagnostics.Debug.WriteLine(ex.Message);
        }
        return result;
    }

    internal static Bitmap OpenStockPreview(string presetId)
    {
        using (Stream stream = typeof(WallpaperEditor).Assembly.GetManifestResourceStream("starlight.payload.zip"))
        using (var archive = new ZipArchive(stream))
        {
            WallpaperPreset[] list;
            using (var reader = new StreamReader(archive.GetEntry("assets/wallpapers/presets.json").Open(), Encoding.UTF8))
                list = new JavaScriptSerializer().Deserialize<WallpaperPreset[]>(reader.ReadToEnd());
            WallpaperPreset match = null;
            foreach (WallpaperPreset item in list)
                if (string.Equals(item.Id, presetId, StringComparison.OrdinalIgnoreCase)) { match = item; break; }
            if (match == null && list.Length > 0) match = list[0];
            if (match == null) return null;
            ZipArchiveEntry entry = archive.GetEntry("assets/wallpapers/" + match.File);
            if (entry == null) return null;
            using (Stream input = entry.Open())
                return ReadPicture(input, Path.GetExtension(match.File).ToLowerInvariant());
        }
    }

    public WallpaperEditor(Dictionary<string, WallpaperChoice> existing, bool isChinese)
    {
        chinese = isChinese;
        Choices = new Dictionary<string, WallpaperChoice>();
        if (existing != null)
        {
            foreach (var pair in existing)
                if (pair.Value != null) Choices[pair.Key] = pair.Value.Clone();
        }

        stock = new ZipArchive(typeof(WallpaperEditor).Assembly.GetManifestResourceStream("starlight.payload.zip"));
        try
        {
            using (var reader = new StreamReader(stock.GetEntry("assets/wallpapers/presets.json").Open(), Encoding.UTF8))
            {
                foreach (WallpaperPreset item in new JavaScriptSerializer().Deserialize<WallpaperPreset[]>(reader.ReadToEnd()))
                {
                    presets.Add(item);
                    if (!Choices.ContainsKey(item.Id)) Choices[item.Id] = new WallpaperChoice();
                }
            }

            BuildLayout();
            for (int i = 0; i < presets.Count; i++) RefreshSlotCard(i, true);
            SelectSlot(0);
        }
        catch
        {
            stock.Dispose();
            throw;
        }
    }

    private WallpaperPreset SelectedPreset { get { return presets[selectedIndex]; } }
    private WallpaperChoice ChoiceFor(int index)
    {
        string id = presets[index].Id;
        WallpaperChoice c;
        if (!Choices.TryGetValue(id, out c)) Choices[id] = c = new WallpaperChoice();
        return c;
    }

    private string DisplayNameFor(int index)
    {
        WallpaperChoice c = ChoiceFor(index);
        return !string.IsNullOrEmpty(c.Name) ? c.Name : presets[index].DefaultName(chinese);
    }

    private string EffectiveToneFor(int index)
    {
        WallpaperChoice c = ChoiceFor(index);
        if (c.Tone == "light" || c.Tone == "dark") return c.Tone;
        return presets[index].Tone == "dark" ? "dark" : "light";
    }

    private int ActiveSlotCount()
    {
        int count = 0;
        for (int i = 0; i < presets.Count; i++)
            if (!ChoiceFor(i).Removed) count++;
        return count;
    }

    private void BuildLayout()
    {
        Text = T("Wallpaper Studio", "壁纸槽位编辑器");
        StartPosition = FormStartPosition.CenterParent;
        AutoScaleDimensions = new SizeF(96, 96);
        AutoScaleMode = AutoScaleMode.Dpi;
        FormBorderStyle = FormBorderStyle.None;
        BackColor = StarlightPalette.Canvas;
        ForeColor = StarlightPalette.TextPrimary;
        Font = StarlightPalette.Font(9.5f, false, chinese);
        ClientSize = new Size(996, 712);
        MinimumSize = new Size(860, 620);
        DoubleBuffered = true;
        Padding = new Padding(1);
        try { appIcon = StarlightChrome.CreateAppIcon(); Icon = appIcon; } catch { }
        HandleCreated += delegate { StarlightChrome.ApplyWindowEffects(this); };

        var root = new TableLayoutPanel {
            Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 4, Margin = Padding.Empty,
            BackColor = StarlightPalette.Canvas
        };
        root.RowStyles.Add(new RowStyle(SizeType.Absolute, 56));
        root.RowStyles.Add(new RowStyle(SizeType.Absolute, 148));
        root.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        root.RowStyles.Add(new RowStyle(SizeType.Absolute, 62));
        Controls.Add(root);

        root.Controls.Add(BuildHeader(), 0, 0);
        root.Controls.Add(BuildSlotStrip(), 0, 1);
        root.Controls.Add(BuildWorkspace(), 0, 2);
        root.Controls.Add(BuildFooter(), 0, 3);

        CancelButton = cancelBtn;
    }

    private Control BuildHeader()
    {
        var bar = new Panel { Dock = DockStyle.Fill, Margin = Padding.Empty, BackColor = StarlightPalette.HeaderBg };
        bar.Paint += delegate(object sender, PaintEventArgs e)
        {
            using (var pen = new Pen(StarlightPalette.BorderSubtle, 1f))
                e.Graphics.DrawLine(pen, 0, bar.Height - 1, bar.Width, bar.Height - 1);
        };
        bar.MouseDown += delegate(object sender, MouseEventArgs e)
        {
            if (e.Button == MouseButtons.Left) StarlightChrome.BeginDrag(this);
        };

        var leftFlow = new FlowLayoutPanel {
            Dock = DockStyle.Left, Width = 540, FlowDirection = FlowDirection.LeftToRight,
            WrapContents = false, Padding = new Padding(20, 14, 0, 0), BackColor = StarlightPalette.HeaderBg
        };
        leftFlow.MouseDown += delegate(object sender, MouseEventArgs e)
        {
            if (e.Button == MouseButtons.Left) StarlightChrome.BeginDrag(this);
        };

        var title = new Label {
            Text = T("✦  Wallpaper Studio", "✦  壁纸槽位编辑器"),
            AutoSize = true, UseMnemonic = false, Margin = new Padding(0, 1, 12, 0),
            ForeColor = StarlightPalette.TextPrimary, BackColor = StarlightPalette.HeaderBg,
            Font = StarlightPalette.Font(12f, true, chinese)
        };
        title.MouseDown += delegate(object sender, MouseEventArgs e)
        {
            if (e.Button == MouseButtons.Left) StarlightChrome.BeginDrag(this);
        };
        leftFlow.Controls.Add(title);

        activeCountPill.Height = 22;
        activeCountPill.Margin = new Padding(0, 3, 0, 0);
        activeCountPill.BackColor = StarlightPalette.HeaderBg;
        leftFlow.Controls.Add(activeCountPill);
        bar.Controls.Add(leftFlow);

        var right = new FlowLayoutPanel {
            Dock = DockStyle.Right, Width = 340, FlowDirection = FlowDirection.RightToLeft,
            WrapContents = false, Padding = new Padding(0, 11, 14, 0), BackColor = StarlightPalette.HeaderBg
        };
        right.MouseDown += delegate(object sender, MouseEventArgs e)
        {
            if (e.Button == MouseButtons.Left) StarlightChrome.BeginDrag(this);
        };

        closeBtn.Kind = StarButtonKind.ChromeClose;
        closeBtn.CornerRadius = 8;
        closeBtn.Text = "✕";
        closeBtn.Font = new Font("Segoe UI", 9.5f);
        closeBtn.Size = new Size(32, 32);
        closeBtn.Margin = new Padding(8, 0, 0, 0);
        closeBtn.DialogResult = DialogResult.Cancel;
        closeBtn.AccessibleName = T("Close", "关闭");
        right.Controls.Add(closeBtn);

        restoreAllBtn.Kind = StarButtonKind.Ghost;
        restoreAllBtn.CornerRadius = 8;
        restoreAllBtn.Text = T("Restore all", "全部恢复默认");
        restoreAllBtn.Font = StarlightPalette.Font(8.8f, true, chinese);
        restoreAllBtn.Size = new Size(chinese ? 106 : 96, 32);
        restoreAllBtn.Margin = new Padding(8, 0, 0, 0);
        restoreAllBtn.Click += delegate { RestoreAllDefaults(); };
        right.Controls.Add(restoreAllBtn);

        batchImportBtn.Kind = StarButtonKind.AccentGhost;
        batchImportBtn.CornerRadius = 8;
        batchImportBtn.Text = T("+ Batch import…", "+ 批量导入…");
        batchImportBtn.Font = StarlightPalette.Font(8.8f, true, chinese);
        batchImportBtn.Size = new Size(chinese ? 114 : 126, 32);
        batchImportBtn.Margin = Padding.Empty;
        batchImportBtn.Click += delegate { BatchBrowse(); };
        right.Controls.Add(batchImportBtn);

        bar.Controls.Add(right);
        return bar;
    }

    private Control BuildSlotStrip()
    {
        var strip = new TableLayoutPanel {
            Dock = DockStyle.Fill, ColumnCount = 4, RowCount = 1,
            Padding = new Padding(18, 12, 18, 8), Margin = Padding.Empty,
            BackColor = StarlightPalette.Canvas
        };
        for (int i = 0; i < 4; i++) strip.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 25));

        for (int i = 0; i < presets.Count; i++)
        {
            int slotIdx = i;
            var card = new WallpaperSlotCard(slotIdx, chinese) {
                Dock = DockStyle.Fill,
                Margin = new Padding(i == 0 ? 0 : 6, 0, i == 3 ? 0 : 6, 0)
            };
            card.SlotClicked += delegate { SelectSlot(slotIdx); };
            card.QuickActionClicked += delegate
            {
                if (ChoiceFor(slotIdx).Removed) RestoreSlot(slotIdx);
                else ClearSlot(slotIdx);
            };
            card.FilesDropped += delegate(string[] files) { ImportBatch(files, slotIdx, false); };
            slotCards.Add(card);
            strip.Controls.Add(card, i, 0);
        }
        return strip;
    }

    private Control BuildWorkspace()
    {
        var split = new TableLayoutPanel {
            Dock = DockStyle.Fill, ColumnCount = 2, RowCount = 1,
            Padding = new Padding(18, 4, 18, 12), Margin = Padding.Empty,
            BackColor = StarlightPalette.Canvas
        };
        split.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        split.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 300));

        // Left: 16:9 Stage Card
        var stageCard = new StarCard { Dock = DockStyle.Fill, Margin = new Padding(0, 0, 12, 0), Padding = new Padding(12) };
        var stageLayout = new TableLayoutPanel {
            Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 2, Margin = Padding.Empty,
            BackColor = StarlightPalette.Surface
        };
        stageLayout.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        stageLayout.RowStyles.Add(new RowStyle(SizeType.Absolute, 42));

        preview.Dock = DockStyle.Fill;
        preview.Margin = new Padding(0, 0, 0, 8);
        preview.AllowDrop = true;
        preview.Chinese = chinese;
        preview.AccessibleName = T("Wallpaper crop preview", "壁纸构图预览");
        preview.ZoomRequested += delegate(int delta)
        {
            if (ChoiceFor(selectedIndex).Removed) return;
            zoomSlider.Value = Math.Max(zoomSlider.Minimum, Math.Min(zoomSlider.Maximum, zoomSlider.Value + delta));
        };
        preview.CropChanged += delegate { slotCards[selectedIndex].Invalidate(); };
        preview.DragEnter += delegate(object sender, DragEventArgs e)
        {
            e.Effect = e.Data.GetDataPresent(DataFormats.FileDrop) ? DragDropEffects.Copy : DragDropEffects.None;
        };
        preview.DragDrop += delegate(object sender, DragEventArgs e)
        {
            var files = e.Data.GetData(DataFormats.FileDrop) as string[];
            if (files != null && files.Length > 0) ImportBatch(files, selectedIndex, files.Length > 1);
        };
        stageLayout.Controls.Add(preview, 0, 0);

        // Zoom Toolbar
        var zoomBar = new TableLayoutPanel {
            Dock = DockStyle.Fill, ColumnCount = 6, RowCount = 1, Margin = Padding.Empty,
            BackColor = StarlightPalette.Surface
        };
        zoomBar.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        zoomBar.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 32));
        zoomBar.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        zoomBar.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 32));
        zoomBar.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 62));
        zoomBar.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, chinese ? 94 : 102));

        var zoomCaption = new Label {
            Text = T("Zoom", "缩放"), AutoSize = true, UseMnemonic = false, Anchor = AnchorStyles.Left,
            ForeColor = StarlightPalette.TextSecondary, BackColor = StarlightPalette.Surface,
            Font = StarlightPalette.Font(9f, true, chinese), Margin = new Padding(2, 0, 8, 0)
        };
        zoomBar.Controls.Add(zoomCaption, 0, 0);

        zoomMinusBtn.Kind = StarButtonKind.Secondary;
        zoomMinusBtn.CornerRadius = 7;
        zoomMinusBtn.Text = "−";
        zoomMinusBtn.Font = new Font("Segoe UI Semibold", 10f);
        zoomMinusBtn.Size = new Size(28, 28);
        zoomMinusBtn.Anchor = AnchorStyles.None;
        zoomMinusBtn.Click += delegate { zoomSlider.Value -= 15; };
        zoomBar.Controls.Add(zoomMinusBtn, 1, 0);

        zoomSlider.Dock = DockStyle.Fill;
        zoomSlider.Margin = new Padding(4, 6, 4, 6);
        zoomSlider.AccessibleName = T("Wallpaper zoom", "壁纸缩放");
        zoomSlider.ValueChanged += delegate
        {
            if (syncing || ChoiceFor(selectedIndex).Removed) return;
            ChoiceFor(selectedIndex).Zoom = zoomSlider.Value / 100.0;
            zoomValueLabel.Text = zoomSlider.Value + "%";
            preview.Invalidate();
            slotCards[selectedIndex].Invalidate();
        };
        zoomBar.Controls.Add(zoomSlider, 2, 0);

        zoomPlusBtn.Kind = StarButtonKind.Secondary;
        zoomPlusBtn.CornerRadius = 7;
        zoomPlusBtn.Text = "+";
        zoomPlusBtn.Font = new Font("Segoe UI Semibold", 10f);
        zoomPlusBtn.Size = new Size(28, 28);
        zoomPlusBtn.Anchor = AnchorStyles.None;
        zoomPlusBtn.Click += delegate { zoomSlider.Value += 15; };
        zoomBar.Controls.Add(zoomPlusBtn, 3, 0);

        zoomValueLabel.Dock = DockStyle.Fill;
        zoomValueLabel.UseMnemonic = false;
        zoomValueLabel.TextAlign = ContentAlignment.MiddleCenter;
        zoomValueLabel.ForeColor = StarlightPalette.AccentText;
        zoomValueLabel.BackColor = StarlightPalette.Surface;
        zoomValueLabel.Font = new Font("Segoe UI Semibold", 9.2f);
        zoomBar.Controls.Add(zoomValueLabel, 4, 0);

        resetCropBtn.Kind = StarButtonKind.Secondary;
        resetCropBtn.CornerRadius = 8;
        resetCropBtn.Text = T("Reset crop", "重置构图");
        resetCropBtn.Font = StarlightPalette.Font(8.5f, true, chinese);
        resetCropBtn.Dock = DockStyle.Fill;
        resetCropBtn.Margin = new Padding(4, 4, 0, 4);
        resetCropBtn.Click += delegate
        {
            ChoiceFor(selectedIndex).ResetCrop();
            SyncZoom();
            preview.Invalidate();
            slotCards[selectedIndex].Invalidate();
        };
        zoomBar.Controls.Add(resetCropBtn, 5, 0);

        stageLayout.Controls.Add(zoomBar, 0, 1);
        stageCard.Controls.Add(stageLayout);
        split.Controls.Add(stageCard, 0, 0);

        // Right: Selected Slot Inspector Card
        split.Controls.Add(BuildInspector(), 1, 0);
        return split;
    }

    private Control BuildInspector()
    {
        var card = new StarCard { Dock = DockStyle.Fill, Margin = Padding.Empty, Padding = new Padding(16) };
        var stack = new TableLayoutPanel {
            Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 11, Margin = Padding.Empty,
            BackColor = StarlightPalette.Surface
        };
        stack.RowStyles.Add(new RowStyle(SizeType.Absolute, 30));  // 0: Slot header
        stack.RowStyles.Add(new RowStyle(SizeType.Absolute, 24));  // 1: Name label
        stack.RowStyles.Add(new RowStyle(SizeType.Absolute, 38));  // 2: Name input
        stack.RowStyles.Add(new RowStyle(SizeType.Absolute, 34));  // 3: Name hint
        stack.RowStyles.Add(new RowStyle(SizeType.Absolute, 24));  // 4: Tone label
        stack.RowStyles.Add(new RowStyle(SizeType.Absolute, 38));  // 5: Tone segmented toggle
        stack.RowStyles.Add(new RowStyle(SizeType.Absolute, 24));  // 6: Source label
        stack.RowStyles.Add(new RowStyle(SizeType.Absolute, 36));  // 7: Source readout
        stack.RowStyles.Add(new RowStyle(SizeType.Absolute, 42));  // 8: Choose image button
        stack.RowStyles.Add(new RowStyle(SizeType.Absolute, 38));  // 9: Restore / Clear buttons
        stack.RowStyles.Add(new RowStyle(SizeType.Percent, 100));  // 10: Tip footer

        // Row 0: Slot header + status badge
        var head = new Panel { Dock = DockStyle.Fill, Margin = Padding.Empty, BackColor = StarlightPalette.Surface };
        inspectorSlotTitle.AutoSize = true;
        inspectorSlotTitle.UseMnemonic = false;
        inspectorSlotTitle.Location = new Point(0, 3);
        inspectorSlotTitle.ForeColor = StarlightPalette.TextPrimary;
        inspectorSlotTitle.Font = StarlightPalette.Font(11f, true, chinese);
        inspectorStatusBadge.Height = 22;
        inspectorStatusBadge.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        head.Controls.Add(inspectorSlotTitle);
        head.Controls.Add(inspectorStatusBadge);
        head.Resize += delegate { inspectorStatusBadge.Left = head.Width - inspectorStatusBadge.Width; inspectorStatusBadge.Top = 3; };
        stack.Controls.Add(head, 0, 0);

        // Row 1-3: Rename field
        stack.Controls.Add(FieldLabel(T("Wallpaper name", "壁纸名称")), 0, 1);

        nameBox.Dock = DockStyle.Fill;
        nameBox.Margin = new Padding(0, 2, 0, 0);
        nameBox.Font = StarlightPalette.Font(9.5f, false, chinese);
        nameBox.Inner.AccessibleName = T("Wallpaper name", "壁纸名称");
        nameBox.TextChanged += delegate
        {
            if (syncing) return;
            string trimmed = nameBox.Text.Trim();
            ChoiceFor(selectedIndex).Name = string.IsNullOrEmpty(trimmed) ? null : trimmed;
            RefreshSlotCard(selectedIndex, false);
        };
        nameBox.Inner.KeyDown += delegate(object sender, KeyEventArgs e)
        {
            if (e.KeyCode == Keys.Enter)
            {
                e.SuppressKeyPress = true;
                preview.Focus();
            }
        };
        stack.Controls.Add(nameBox, 0, 2);

        var nameHint = new Label {
            Text = T("Syncs to Antigravity menu & switcher", "同步显示在壁纸菜单与右下角按钮"),
            Dock = DockStyle.Fill, UseMnemonic = false,
            ForeColor = StarlightPalette.TextMuted, BackColor = StarlightPalette.Surface,
            Font = StarlightPalette.Font(8.1f, false, chinese), Margin = new Padding(0, 4, 0, 4)
        };
        stack.Controls.Add(nameHint, 0, 3);

        // Row 4-5: Glass tone
        stack.Controls.Add(FieldLabel(T("Interface glass tone", "界面磨砂色调")), 0, 4);
        toneToggle.SetOptions(T("Light glass", "浅色玻璃"), T("Dark glass", "深色玻璃"));
        toneToggle.Font = StarlightPalette.Font(8.6f, true, chinese);
        toneToggle.Dock = DockStyle.Fill;
        toneToggle.Margin = new Padding(0, 2, 0, 6);
        toneToggle.AccessibleName = T("Interface glass tone", "界面磨砂色调");
        toneToggle.SelectedIndexChanged += delegate
        {
            if (syncing || ChoiceFor(selectedIndex).Removed) return;
            string chosen = toneToggle.SelectedIndex == 1 ? "dark" : "light";
            ChoiceFor(selectedIndex).Tone = chosen == SelectedPreset.Tone ? null : chosen;
            RefreshSlotCard(selectedIndex, false);
        };
        stack.Controls.Add(toneToggle, 0, 5);

        // Row 6-7: Image source
        stack.Controls.Add(FieldLabel(T("Image source", "壁纸图片来源")), 0, 6);
        var sourceBox = new StarCard {
            Dock = DockStyle.Fill, CornerRadius = 8, FillColor = StarlightPalette.InputBg,
            BorderColor = StarlightPalette.BorderSubtle, Margin = new Padding(0, 2, 0, 4), Padding = new Padding(9, 0, 9, 0)
        };
        sourceText.Dock = DockStyle.Fill;
        sourceText.UseMnemonic = false;
        sourceText.AutoEllipsis = true;
        sourceText.TextAlign = ContentAlignment.MiddleLeft;
        sourceText.ForeColor = StarlightPalette.TextSecondary;
        sourceText.BackColor = StarlightPalette.InputBg;
        sourceText.Font = StarlightPalette.Font(8.6f, false, chinese);
        sourceBox.Controls.Add(sourceText);
        stack.Controls.Add(sourceBox, 0, 7);

        // Row 8: Choose image CTA
        chooseImageBtn.Kind = StarButtonKind.AccentGhost;
        chooseImageBtn.CornerRadius = 9;
        chooseImageBtn.Text = T("Choose image…", "选择图片…");
        chooseImageBtn.Font = StarlightPalette.Font(9.2f, true, chinese);
        chooseImageBtn.Dock = DockStyle.Fill;
        chooseImageBtn.Margin = new Padding(0, 4, 0, 4);
        chooseImageBtn.Click += delegate { BrowseSingle(); };
        stack.Controls.Add(chooseImageBtn, 0, 8);

        // Row 9: Restore default & Clear slot
        var pair = new TableLayoutPanel {
            Dock = DockStyle.Fill, ColumnCount = 2, RowCount = 1, Margin = new Padding(0, 2, 0, 2),
            BackColor = StarlightPalette.Surface
        };
        pair.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 52));
        pair.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 48));

        restoreSlotBtn.Kind = StarButtonKind.Secondary;
        restoreSlotBtn.CornerRadius = 8;
        restoreSlotBtn.Text = T("Restore default", "恢复默认");
        restoreSlotBtn.Font = StarlightPalette.Font(8.6f, true, chinese);
        restoreSlotBtn.Dock = DockStyle.Fill;
        restoreSlotBtn.Margin = new Padding(0, 0, 4, 0);
        restoreSlotBtn.Click += delegate { RestoreSlot(selectedIndex); };
        pair.Controls.Add(restoreSlotBtn, 0, 0);

        clearSlotBtn.Kind = StarButtonKind.Danger;
        clearSlotBtn.CornerRadius = 8;
        clearSlotBtn.Text = T("Clear slot", "清空槽位");
        clearSlotBtn.Font = StarlightPalette.Font(8.6f, true, chinese);
        clearSlotBtn.Dock = DockStyle.Fill;
        clearSlotBtn.Margin = new Padding(4, 0, 0, 0);
        clearSlotBtn.Click += delegate { ClearSlot(selectedIndex); };
        pair.Controls.Add(clearSlotBtn, 1, 0);
        stack.Controls.Add(pair, 0, 9);

        // Row 10: Bottom tip box
        var tipWrap = new Panel { Dock = DockStyle.Fill, Margin = new Padding(0, 8, 0, 0), BackColor = StarlightPalette.Surface };
        var tipCard = new StarCard {
            Dock = DockStyle.Bottom, Height = 56, CornerRadius = 9,
            FillColor = Color.FromArgb(18, 14, 35), BorderColor = Color.FromArgb(38, 31, 68),
            Padding = new Padding(10, 7, 10, 7)
        };
        var tipLabel = new Label {
            Dock = DockStyle.Fill, UseMnemonic = false,
            Text = T("Drag preview to pan · Scroll to zoom\nDrop 1–4 images anywhere to import",
                     "拖动画面调整构图 · 滚轮缩放画面\n拖入 1–4 张图片可批量填充槽位"),
            ForeColor = StarlightPalette.TextMuted, BackColor = Color.FromArgb(18, 14, 35),
            Font = StarlightPalette.Font(8.1f, false, chinese)
        };
        tipCard.Controls.Add(tipLabel);
        tipWrap.Controls.Add(tipCard);
        stack.Controls.Add(tipWrap, 0, 10);

        card.Controls.Add(stack);
        return card;
    }

    private Label FieldLabel(string text)
    {
        return new Label {
            Text = text, AutoSize = true, UseMnemonic = false, Anchor = AnchorStyles.Left | AnchorStyles.Bottom,
            ForeColor = StarlightPalette.TextPrimary, BackColor = StarlightPalette.Surface,
            Font = StarlightPalette.Font(8.8f, true, chinese), Margin = new Padding(0, 4, 0, 1)
        };
    }

    private Control BuildFooter()
    {
        var bar = new Panel { Dock = DockStyle.Fill, Margin = Padding.Empty, BackColor = StarlightPalette.FooterBg };
        bar.Paint += delegate(object sender, PaintEventArgs e)
        {
            using (var pen = new Pen(StarlightPalette.BorderSubtle, 1f))
                e.Graphics.DrawLine(pen, 0, 0, bar.Width, 0);
        };

        footerStatus.Bounds = new Rectangle(22, 19, 620, 24);
        footerStatus.UseMnemonic = false;
        footerStatus.Anchor = AnchorStyles.Left | AnchorStyles.Right | AnchorStyles.Top;
        footerStatus.AutoEllipsis = true;
        footerStatus.ForeColor = StarlightPalette.TextSecondary;
        footerStatus.BackColor = StarlightPalette.FooterBg;
        footerStatus.Font = StarlightPalette.Font(8.8f, false, chinese);
        bar.Controls.Add(footerStatus);

        var actions = new FlowLayoutPanel {
            Dock = DockStyle.Right, Width = 286, FlowDirection = FlowDirection.RightToLeft,
            WrapContents = false, Padding = new Padding(0, 13, 20, 0), BackColor = StarlightPalette.FooterBg
        };

        applyBtn.Kind = StarButtonKind.Primary;
        applyBtn.CornerRadius = 9;
        applyBtn.Text = T("Apply changes", "应用更改");
        applyBtn.Font = StarlightPalette.Font(9.4f, true, chinese);
        applyBtn.Size = new Size(chinese ? 128 : 138, 36);
        applyBtn.Margin = new Padding(10, 0, 0, 0);
        applyBtn.DialogResult = DialogResult.OK;
        actions.Controls.Add(applyBtn);

        cancelBtn.Kind = StarButtonKind.Secondary;
        cancelBtn.CornerRadius = 9;
        cancelBtn.Text = T("Cancel", "取消");
        cancelBtn.Font = StarlightPalette.Font(9.2f, true, chinese);
        cancelBtn.Size = new Size(92, 36);
        cancelBtn.Margin = Padding.Empty;
        cancelBtn.DialogResult = DialogResult.Cancel;
        actions.Controls.Add(cancelBtn);

        bar.Controls.Add(actions);
        return bar;
    }

    private void SelectSlot(int index)
    {
        if (index < 0 || index >= presets.Count) return;
        selectedIndex = index;
        for (int i = 0; i < slotCards.Count; i++) slotCards[i].Selected = (i == selectedIndex);
        RefreshSelectedSlotUI();
    }

    private void RefreshSlotCard(int index, bool reloadThumbnail)
    {
        WallpaperPreset spec = presets[index];
        WallpaperChoice choice = ChoiceFor(index);
        WallpaperSlotCard card = slotCards[index];

        Bitmap thumb = null;
        if (reloadThumbnail && !choice.Removed)
        {
            try
            {
                using (Bitmap full = LoadSlotBitmap(index))
                    if (full != null) thumb = CreateThumbnail(full, 360, 202);
            }
            catch (Exception ex) { System.Diagnostics.Debug.WriteLine(ex.Message); }
        }

        card.UpdateCard(
            DisplayNameFor(index),
            EffectiveToneFor(index) == "dark",
            choice,
            reloadThumbnail ? thumb : null,
            reloadThumbnail);
    }

    private void RefreshSelectedSlotUI()
    {
        WallpaperPreset spec = SelectedPreset;
        WallpaperChoice choice = ChoiceFor(selectedIndex);
        bool removed = choice.Removed;
        bool isCustom = !removed && !string.IsNullOrEmpty(choice.File);

        syncing = true;
        try
        {
            inspectorSlotTitle.Text = chinese
                ? string.Format("槽位 {0}", selectedIndex + 1)
                : string.Format("Slot {0}", selectedIndex + 1);

            Font badgeFont = StarlightPalette.Font(8f, true, chinese);
            if (removed)
            {
                inspectorStatusBadge.SetBadge(T("Empty", "已清空"),
                    StarlightPalette.DangerSoft, StarlightPalette.DangerBorder, Color.FromArgb(253, 164, 175), badgeFont);
            }
            else if (isCustom)
            {
                inspectorStatusBadge.SetBadge(T("Custom", "自定义"),
                    StarlightPalette.AccentSoft, Color.FromArgb(110, 84, 198), StarlightPalette.AccentText, badgeFont);
            }
            else
            {
                inspectorStatusBadge.SetBadge(T("Built-in", "默认"),
                    Color.FromArgb(34, 28, 64), StarlightPalette.BorderStrong, StarlightPalette.TextSecondary, badgeFont);
            }
            if (inspectorStatusBadge.Parent != null)
                inspectorStatusBadge.Left = inspectorStatusBadge.Parent.Width - inspectorStatusBadge.Width;

            nameBox.Placeholder = spec.DefaultName(chinese);
            nameBox.Text = choice.Name ?? string.Empty;
            nameBox.Enabled = !removed;

            toneToggle.SelectedIndex = EffectiveToneFor(selectedIndex) == "dark" ? 1 : 0;
            toneToggle.Enabled = !removed;

            if (removed)
            {
                sourceText.Text = T("Empty — hidden in Antigravity", "空槽位 — 不会显示在 Antigravity 中");
                tips.SetToolTip(sourceText, string.Empty);
            }
            else if (isCustom)
            {
                sourceText.Text = Path.GetFileName(choice.File);
                tips.SetToolTip(sourceText, choice.File);
            }
            else
            {
                sourceText.Text = T("Built-in: ", "内置预设：") + spec.DefaultName(chinese);
                tips.SetToolTip(sourceText, spec.File);
            }

            clearSlotBtn.Enabled = !removed;
            restoreSlotBtn.Enabled = !choice.IsDefault();
            zoomSlider.Enabled = !removed;
            zoomMinusBtn.Enabled = !removed;
            zoomPlusBtn.Enabled = !removed;
            resetCropBtn.Enabled = !removed;
        }
        finally
        {
            syncing = false;
        }

        RefreshPreview();
        UpdateGlobalSummary();
    }

    private void UpdateGlobalSummary()
    {
        int active = ActiveSlotCount();
        string countText = chinese
            ? string.Format("已启用 {0} / {1} 个槽位", active, presets.Count)
            : string.Format("{0} / {1} slots active", active, presets.Count);
        Font badgeFont = StarlightPalette.Font(8.2f, true, chinese);

        if (active == 0)
        {
            activeCountPill.SetBadge(countText, StarlightPalette.WarningSoft,
                Color.FromArgb(148, 108, 34), StarlightPalette.Warning, badgeFont);
            footerStatus.Text = T("Keep at least 1 active wallpaper slot to apply changes.",
                "请至少保留 1 个非空壁纸槽位才能应用更改。");
            footerStatus.ForeColor = StarlightPalette.Warning;
            applyBtn.Enabled = false;
        }
        else
        {
            activeCountPill.SetBadge(countText, StarlightPalette.AccentSoft,
                Color.FromArgb(98, 74, 178), StarlightPalette.AccentText, badgeFont);
            footerStatus.Text = T("Changes take effect after clicking Install & restart on the main screen.",
                "点击主界面的「安装并重启」后，新壁纸与槽位名称会同步生效。");
            footerStatus.ForeColor = StarlightPalette.TextSecondary;
            applyBtn.Enabled = true;
        }
    }

    private void RefreshPreview()
    {
        WallpaperChoice choice = ChoiceFor(selectedIndex);
        if (choice.Removed)
        {
            preview.SetEmpty(selectedIndex + 1);
            SyncZoom();
            return;
        }

        try
        {
            Bitmap bmp = LoadSlotBitmap(selectedIndex);
            preview.SetPicture(bmp, choice, false);
        }
        catch (Exception ex)
        {
            preview.SetPicture(null, choice, true);
            System.Diagnostics.Debug.WriteLine(ex.Message);
        }
        SyncZoom();
    }

    private Bitmap LoadSlotBitmap(int index)
    {
        WallpaperPreset spec = presets[index];
        WallpaperChoice choice = ChoiceFor(index);
        string inputPath = choice.File;
        string name = string.IsNullOrEmpty(inputPath) ? spec.File : inputPath;
        using (Stream input = string.IsNullOrEmpty(inputPath)
            ? stock.GetEntry("assets/wallpapers/" + name).Open()
            : File.OpenRead(inputPath))
            return ReadPicture(input, Path.GetExtension(name).ToLowerInvariant());
    }

    private void SyncZoom()
    {
        syncing = true;
        WallpaperChoice choice = ChoiceFor(selectedIndex);
        choice.Zoom = Math.Max(1, Math.Min(4, choice.Zoom));
        zoomSlider.Value = (int)Math.Round(choice.Zoom * 100);
        zoomValueLabel.Text = choice.Removed ? "—" : (zoomSlider.Value + "%");
        syncing = false;
    }

    private void BrowseSingle()
    {
        using (var dialog = new OpenFileDialog {
            Filter = ImageFilter, CheckFileExists = true, Multiselect = true,
            Title = T("Choose wallpaper image(s)", "选择壁纸图片（支持单选或多选）")
        })
        {
            WallpaperChoice current = ChoiceFor(selectedIndex);
            if (Directory.Exists(lastFolder)) dialog.InitialDirectory = lastFolder;
            else if (!string.IsNullOrEmpty(current.File) && File.Exists(current.File))
                dialog.InitialDirectory = Path.GetDirectoryName(current.File);
            if (dialog.ShowDialog(this) == DialogResult.OK && dialog.FileNames.Length > 0)
                ImportBatch(dialog.FileNames, selectedIndex, false);
        }
    }

    private void BatchBrowse()
    {
        using (var dialog = new OpenFileDialog {
            Filter = ImageFilter, CheckFileExists = true, Multiselect = true,
            Title = T("Batch import up to 4 wallpapers", "批量导入壁纸（最多 4 张）")
        })
        {
            if (Directory.Exists(lastFolder)) dialog.InitialDirectory = lastFolder;
            if (dialog.ShowDialog(this) == DialogResult.OK && dialog.FileNames.Length > 0)
                ImportBatch(dialog.FileNames, selectedIndex, true);
        }
    }

    private List<int> BuildTargetSlots(int startIndex, bool preferEmptyFirst, int count)
    {
        var targets = new List<int>();
        if (preferEmptyFirst)
        {
            for (int i = 0; i < presets.Count && targets.Count < count; i++)
                if (ChoiceFor(i).Removed) targets.Add(i);
        }
        for (int offset = 0; offset < presets.Count && targets.Count < count; offset++)
        {
            int idx = (startIndex + offset) % presets.Count;
            if (!targets.Contains(idx)) targets.Add(idx);
        }
        return targets;
    }

    private void ImportBatch(string[] paths, int startIndex, bool preferEmptyFirst)
    {
        if (paths == null || paths.Length == 0) return;
        var validPaths = new List<string>();
        foreach (string p in paths)
            if (!string.IsNullOrWhiteSpace(p) && File.Exists(p)) validPaths.Add(p);
        if (validPaths.Count == 0) return;

        bool truncated = validPaths.Count > presets.Count;
        int limit = Math.Min(validPaths.Count, presets.Count);
        List<int> targetSlots = BuildTargetSlots(startIndex, preferEmptyFirst, limit);
        var errors = new List<string>();
        int firstImported = -1;

        for (int i = 0; i < targetSlots.Count; i++)
        {
            string path = validPaths[i];
            int slotIdx = targetSlots[i];
            try
            {
                ValidateAndRead(path).Dispose();
                WallpaperChoice choice = ChoiceFor(slotIdx);
                bool wasRemoved = choice.Removed;
                choice.Removed = false;
                choice.File = path;
                choice.ResetCrop();
                if (wasRemoved || string.IsNullOrEmpty(choice.Name))
                {
                    string stem = (Path.GetFileNameWithoutExtension(path) ?? string.Empty).Trim();
                    if (stem.Length > MaxNameLength) stem = stem.Substring(0, MaxNameLength).Trim();
                    if (!string.IsNullOrEmpty(stem)) choice.Name = stem;
                }
                lastFolder = Path.GetDirectoryName(path);
                RefreshSlotCard(slotIdx, true);
                if (firstImported < 0) firstImported = slotIdx;
            }
            catch (Exception ex)
            {
                errors.Add(Path.GetFileName(path) + ": " + ex.Message);
            }
        }

        if (firstImported >= 0) SelectSlot(firstImported);
        else RefreshSelectedSlotUI();

        if (errors.Count > 0)
        {
            MessageBox.Show(this, string.Join(Environment.NewLine, errors.ToArray()),
                T("Some images could not be imported", "部分图片无法导入"), MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
        else if (truncated)
        {
            footerStatus.Text = T("Imported the first 4 images into the 4 wallpaper slots.",
                "已按顺序将前 4 张图片导入 4 个壁纸槽位。");
            footerStatus.ForeColor = StarlightPalette.AccentText;
        }
    }

    private void ClearSlot(int index)
    {
        WallpaperChoice choice = ChoiceFor(index);
        choice.Removed = true;
        choice.File = null;
        choice.ResetCrop();
        RefreshSlotCard(index, true);
        if (index == selectedIndex) RefreshSelectedSlotUI();
        else UpdateGlobalSummary();
    }

    private void RestoreSlot(int index)
    {
        ChoiceFor(index).ResetToDefault();
        RefreshSlotCard(index, true);
        if (index == selectedIndex) RefreshSelectedSlotUI();
        else UpdateGlobalSummary();
    }

    private void RestoreAllDefaults()
    {
        for (int i = 0; i < presets.Count; i++)
        {
            ChoiceFor(i).ResetToDefault();
            RefreshSlotCard(i, true);
        }
        RefreshSelectedSlotUI();
    }

    private Bitmap ValidateAndRead(string path)
    {
        string extension = Path.GetExtension(path).ToLowerInvariant();
        if (Array.IndexOf(SupportedExtensions, extension) < 0)
            throw new InvalidDataException(T("Choose a JPEG, PNG, WebP, GIF, or BMP image.",
                "请选择 JPEG、PNG、WebP、GIF 或 BMP 格式的图片。"));
        if (new FileInfo(path).Length > MaxBytes)
            throw new InvalidDataException(T("Choose an image of 12 MiB or smaller.",
                "请选择不超过 12 MiB 的图片。"));
        using (Stream input = File.OpenRead(path))
            return ReadPicture(input, extension);
    }

    private static Bitmap CreateThumbnail(Bitmap source, int maxW, int maxH)
    {
        double ratio = Math.Min((double)maxW / source.Width, (double)maxH / source.Height);
        if (ratio >= 1.0) return new Bitmap(source);
        int w = Math.Max(1, (int)Math.Round(source.Width * ratio));
        int h = Math.Max(1, (int)Math.Round(source.Height * ratio));
        var result = new Bitmap(w, h);
        using (var g = Graphics.FromImage(result))
        {
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.DrawImage(source, 0, 0, w, h);
        }
        return result;
    }

    private static Bitmap ReadPicture(Stream input, string extension)
    {
        if (extension == ".webp")
        {
            using (var stream = new MemoryStream())
            using (var converted = new MemoryStream())
            {
                input.CopyTo(stream);
                stream.Position = 0;
                var decoder = Wic.BitmapDecoder.Create(stream, Wic.BitmapCreateOptions.PreservePixelFormat, Wic.BitmapCacheOption.OnLoad);
                CheckDimensions(decoder.Frames[0].PixelWidth, decoder.Frames[0].PixelHeight);
                var encoder = new Wic.PngBitmapEncoder();
                encoder.Frames.Add(decoder.Frames[0]);
                encoder.Save(converted);
                converted.Position = 0;
                using (var bitmap = new Bitmap(converted)) return new Bitmap(bitmap);
            }
        }
        using (var picture = Image.FromStream(input, true, true))
        {
            CheckDimensions(picture.Width, picture.Height);
            RotateFlipType[] turns = { RotateFlipType.RotateNoneFlipNone, RotateFlipType.RotateNoneFlipNone,
                RotateFlipType.RotateNoneFlipX, RotateFlipType.Rotate180FlipNone, RotateFlipType.Rotate180FlipX,
                RotateFlipType.Rotate90FlipX, RotateFlipType.Rotate90FlipNone, RotateFlipType.Rotate270FlipX,
                RotateFlipType.Rotate270FlipNone };
            if (Array.IndexOf(picture.PropertyIdList, 0x0112) >= 0)
            {
                byte orientation = picture.GetPropertyItem(0x0112).Value[0];
                if (orientation < turns.Length) picture.RotateFlip(turns[orientation]);
            }
            return new Bitmap(picture);
        }
    }

    private static void CheckDimensions(int width, int height)
    {
        if ((long)width * height > 40000000)
            throw new InvalidDataException("Choose an image with at most 40 million pixels / 请选择不超过 4000 万像素的图片。");
    }

    protected override void WndProc(ref Message m)
    {
        const int WM_NCHITTEST = 0x84;
        const int grip = 6;
        if (m.Msg == WM_NCHITTEST)
        {
            base.WndProc(ref m);
            Point pt = PointToClient(new Point(m.LParam.ToInt32()));
            bool left = pt.X <= grip, right = pt.X >= ClientSize.Width - grip;
            bool top = pt.Y <= grip, bottom = pt.Y >= ClientSize.Height - grip;
            if (top && left) m.Result = (IntPtr)13;
            else if (top && right) m.Result = (IntPtr)14;
            else if (bottom && left) m.Result = (IntPtr)16;
            else if (bottom && right) m.Result = (IntPtr)17;
            else if (left) m.Result = (IntPtr)10;
            else if (right) m.Result = (IntPtr)11;
            else if (top) m.Result = (IntPtr)12;
            else if (bottom) m.Result = (IntPtr)15;
            return;
        }
        base.WndProc(ref m);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        using (var pen = new Pen(Color.FromArgb(64, 52, 116), 1f))
            e.Graphics.DrawRectangle(pen, 0, 0, Width - 1, Height - 1);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            if (stock != null) stock.Dispose();
            if (appIcon != null) appIcon.Dispose();
            tips.Dispose();
        }
        base.Dispose(disposing);
    }
}

internal sealed class WallpaperSlotCard : Control
{
    private readonly int slotIndex;
    private readonly bool chinese;
    private Bitmap thumbnail;
    private WallpaperChoice choice;
    private string displayName = string.Empty;
    private bool darkTone;
    private bool selected;
    private bool hovered;
    private bool actionHovered;
    private bool dropHighlighted;
    private Font nameFont;
    private Font badgeFont;
    private Font indexFont;

    public event EventHandler SlotClicked;
    public event EventHandler QuickActionClicked;
    public event Action<string[]> FilesDropped;

    public bool Selected
    {
        get { return selected; }
        set { selected = value; Invalidate(); }
    }

    public WallpaperSlotCard(int index, bool isChinese)
    {
        slotIndex = index;
        chinese = isChinese;
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint | ControlStyles.Selectable, true);
        BackColor = StarlightPalette.Canvas;
        Cursor = Cursors.Hand;
        AllowDrop = true;
        TabStop = true;
        nameFont = StarlightPalette.Font(8.8f, true, chinese);
        badgeFont = StarlightPalette.Font(7.6f, true, chinese);
        indexFont = StarlightPalette.Font(7.6f, true, false);
    }

    public void UpdateCard(string name, bool isDarkTone, WallpaperChoice slotChoice, Bitmap newThumb, bool replaceThumb)
    {
        displayName = name ?? string.Empty;
        darkTone = isDarkTone;
        choice = slotChoice;
        AccessibleName = string.Format("Slot {0}: {1}", slotIndex + 1, displayName);
        if (replaceThumb)
        {
            if (thumbnail != null) thumbnail.Dispose();
            thumbnail = newThumb;
        }
        Invalidate();
    }

    private Rectangle ActionRect()
    {
        return new Rectangle(Width - 30, Height - 29, 22, 22);
    }

    protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); hovered = true; Invalidate(); }
    protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); hovered = false; actionHovered = false; Invalidate(); }
    protected override void OnMouseMove(MouseEventArgs e)
    {
        base.OnMouseMove(e);
        bool overAction = ActionRect().Contains(e.Location);
        if (actionHovered != overAction) { actionHovered = overAction; Invalidate(); }
    }
    protected override void OnMouseDown(MouseEventArgs e)
    {
        base.OnMouseDown(e);
        if (e.Button != MouseButtons.Left) return;
        Focus();
        if (ActionRect().Contains(e.Location))
        {
            if (QuickActionClicked != null) QuickActionClicked(this, EventArgs.Empty);
        }
        else if (SlotClicked != null)
        {
            SlotClicked(this, EventArgs.Empty);
        }
    }

    protected override void OnKeyDown(KeyEventArgs e)
    {
        base.OnKeyDown(e);
        if (e.KeyCode == Keys.Space || e.KeyCode == Keys.Enter)
        {
            e.Handled = true;
            if (SlotClicked != null) SlotClicked(this, EventArgs.Empty);
        }
        else if (e.KeyCode == Keys.Delete && choice != null && !choice.Removed)
        {
            e.Handled = true;
            if (QuickActionClicked != null) QuickActionClicked(this, EventArgs.Empty);
        }
    }

    protected override void OnDragEnter(DragEventArgs e)
    {
        base.OnDragEnter(e);
        if (e.Data.GetDataPresent(DataFormats.FileDrop))
        {
            e.Effect = DragDropEffects.Copy;
            dropHighlighted = true;
            Invalidate();
        }
        else e.Effect = DragDropEffects.None;
    }

    protected override void OnDragLeave(EventArgs e)
    {
        base.OnDragLeave(e);
        dropHighlighted = false;
        Invalidate();
    }

    protected override void OnDragDrop(DragEventArgs e)
    {
        base.OnDragDrop(e);
        dropHighlighted = false;
        Invalidate();
        var files = e.Data.GetData(DataFormats.FileDrop) as string[];
        if (files != null && files.Length > 0 && FilesDropped != null) FilesDropped(files);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.Clear(StarlightPalette.Canvas);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
        if (Width < 40 || Height < 40) return;

        var cardRect = new RectangleF(1f, 1f, Width - 2.5f, Height - 2.5f);
        bool removed = choice != null && choice.Removed;
        bool isCustom = choice != null && !removed && !string.IsNullOrEmpty(choice.File);

        Color fill = selected ? Color.FromArgb(30, 23, 58) : (hovered ? StarlightPalette.SurfaceHover : StarlightPalette.Surface);
        Color border = dropHighlighted ? Color.FromArgb(56, 189, 248)
            : (selected ? Color.FromArgb(156, 118, 255) : (hovered ? StarlightPalette.BorderStrong : StarlightPalette.BorderSubtle));
        float borderW = (selected || dropHighlighted) ? 2f : 1f;

        using (var path = StarlightPalette.RoundedRect(cardRect, 12))
        using (var bg = new SolidBrush(fill))
        using (var pen = new Pen(border, borderW))
        {
            g.FillPath(bg, path);
            g.DrawPath(pen, path);
        }

        // Thumbnail frame
        var thumbRect = new Rectangle(8, 8, Width - 16, Math.Max(30, Height - 42));
        using (var thumbPath = StarlightPalette.RoundedRect(thumbRect, 8))
        {
            if (removed || thumbnail == null)
            {
                using (var emptyBg = new SolidBrush(StarlightPalette.InputBg)) g.FillPath(emptyBg, thumbPath);
                using (var dash = new Pen(Color.FromArgb(74, 62, 118), 1f) { DashStyle = DashStyle.Dash })
                    g.DrawPath(dash, thumbPath);
                string emptyMsg = removed ? (chinese ? "空槽位（已清空）" : "Empty slot") : (chinese ? "无预览" : "No preview");
                TextRenderer.DrawText(g, emptyMsg, badgeFont, thumbRect, StarlightPalette.TextMuted,
                    TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);
            }
            else
            {
                GraphicsState state = g.Save();
                g.SetClip(thumbPath);
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                double scale = Math.Max((double)thumbRect.Width / thumbnail.Width, (double)thumbRect.Height / thumbnail.Height) * choice.Zoom;
                double w = thumbnail.Width * scale;
                double h = thumbnail.Height * scale;
                var drawRect = new RectangleF(
                    (float)(thumbRect.Left + (thumbRect.Width - w) * choice.X),
                    (float)(thumbRect.Top + (thumbRect.Height - h) * choice.Y),
                    (float)w, (float)h);
                g.DrawImage(thumbnail, drawRect);
                // Soft top vignette for badge legibility
                using (var topGrad = new LinearGradientBrush(new Rectangle(thumbRect.X, thumbRect.Y, thumbRect.Width, 28),
                    Color.FromArgb(148, 12, 9, 26), Color.FromArgb(0, 12, 9, 26), 90f))
                    g.FillRectangle(topGrad, thumbRect.X, thumbRect.Y, thumbRect.Width, 28);
                g.Restore(state);
            }
        }

        // Slot number + tone dot pill (top-left)
        var idxPill = new RectangleF(thumbRect.X + 6, thumbRect.Y + 6, 40, 18);
        using (var ip = StarlightPalette.RoundedRect(idxPill, 9))
        using (var ib = new SolidBrush(Color.FromArgb(196, 16, 12, 34)))
            g.FillPath(ib, ip);
        using (var dot = new SolidBrush(removed ? StarlightPalette.TextMuted : (darkTone ? Color.FromArgb(138, 122, 248) : Color.FromArgb(253, 230, 168))))
            g.FillEllipse(dot, idxPill.X + 6, idxPill.Y + 6, 6, 6);
        TextRenderer.DrawText(g, "#" + (slotIndex + 1), indexFont,
            new Rectangle((int)idxPill.X + 13, (int)idxPill.Y, 24, 18), Color.FromArgb(236, 230, 255),
            TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);

        // Status badge (top-right)
        string badge = removed ? (chinese ? "已清空" : "Empty")
            : (isCustom ? (chinese ? "自定义" : "Custom") : (chinese ? "默认" : "Built-in"));
        Size bs = TextRenderer.MeasureText(g, badge, badgeFont, new Size(90, 18), TextFormatFlags.NoPrefix);
        int bw = bs.Width + 10;
        var statusPill = new RectangleF(thumbRect.Right - bw - 6, thumbRect.Y + 6, bw, 18);
        Color pillBg = removed ? Color.FromArgb(215, 76, 26, 48)
            : (isCustom ? Color.FromArgb(228, 124, 86, 232) : Color.FromArgb(190, 24, 19, 48));
        Color pillFg = removed ? Color.FromArgb(253, 184, 196)
            : (isCustom ? Color.White : Color.FromArgb(220, 210, 252));
        using (var sp = StarlightPalette.RoundedRect(statusPill, 9))
        using (var sb = new SolidBrush(pillBg))
            g.FillPath(sb, sp);
        TextRenderer.DrawText(g, badge, badgeFont, Rectangle.Round(statusPill), pillFg,
            TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);

        // Bottom row: slot name + quick clear/restore icon
        Rectangle action = ActionRect();
        var nameRect = new Rectangle(10, Height - 30, Math.Max(40, action.Left - 14), 24);
        Color nameColor = removed ? StarlightPalette.TextMuted : (selected ? Color.White : StarlightPalette.TextPrimary);
        string shownName = removed ? (chinese ? "已清空" : "Empty") : displayName;
        TextRenderer.DrawText(g, shownName, nameFont, nameRect, nameColor,
            TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);

        // Quick icon button
        if (actionHovered)
        {
            using (var ap = StarlightPalette.RoundedRect(action, 6))
            using (var ab = new SolidBrush(removed ? StarlightPalette.AccentSoft : StarlightPalette.DangerSoft))
                g.FillPath(ab, ap);
        }
        Color glyphColor = actionHovered
            ? (removed ? StarlightPalette.AccentText : StarlightPalette.Danger)
            : Color.FromArgb(136, 126, 172);
        string glyph = removed ? "↺" : "×";
        using (var gf = new Font("Segoe UI Semibold", removed ? 9.5f : 11f))
        {
            TextRenderer.DrawText(g, glyph, gf, action, glyphColor,
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);
        }
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing && thumbnail != null) thumbnail.Dispose();
        base.Dispose(disposing);
    }
}

internal sealed class WallpaperPreview : Control
{
    private Bitmap image;
    private WallpaperChoice choice;
    private Point last;
    private bool pulling;
    private bool isEmpty;
    private bool loadFailed;
    private int emptySlotNumber;

    public bool Chinese { get; set; }
    public event Action<int> ZoomRequested;
    public event EventHandler CropChanged;

    public WallpaperPreview()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint | ControlStyles.Selectable, true);
        BackColor = StarlightPalette.StageBg;
        Cursor = Cursors.Hand;
        TabStop = true;
    }

    public void SetEmpty(int slotNumber)
    {
        if (image != null) { image.Dispose(); image = null; }
        choice = null;
        isEmpty = true;
        loadFailed = false;
        emptySlotNumber = slotNumber;
        Cursor = Cursors.Default;
        Invalidate();
    }

    public void SetPicture(Bitmap picture, WallpaperChoice crop, bool failed)
    {
        if (image != null) image.Dispose();
        image = picture;
        choice = crop;
        isEmpty = false;
        loadFailed = failed;
        Cursor = image != null ? Cursors.Hand : Cursors.Default;
        Invalidate();
    }

    private Rectangle Frame()
    {
        int pad = 6;
        int availW = Math.Max(0, ClientSize.Width - pad * 2);
        int availH = Math.Max(0, ClientSize.Height - pad * 2);
        int width = Math.Min(availW, availH * 16 / 9);
        int height = width * 9 / 16;
        return new Rectangle((ClientSize.Width - width) / 2, (ClientSize.Height - height) / 2, width, height);
    }

    private RectangleF Crop(Rectangle frame)
    {
        double scale = Math.Max((double)frame.Width / image.Width, (double)frame.Height / image.Height) * choice.Zoom;
        double width = image.Width * scale, height = image.Height * scale;
        return new RectangleF(
            (float)(frame.Left + (frame.Width - width) * choice.X),
            (float)(frame.Top + (frame.Height - height) * choice.Y),
            (float)width, (float)height);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.Clear(StarlightPalette.Surface);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;

        using (var bgPath = StarlightPalette.RoundedRect(new RectangleF(0, 0, Width - 1, Height - 1), 11))
        using (var bgBrush = new SolidBrush(StarlightPalette.StageBg))
            g.FillPath(bgBrush, bgPath);

        Rectangle frame = Frame();
        if (frame.Width < 20 || frame.Height < 20) return;

        using (var framePath = StarlightPalette.RoundedRect(frame, 9))
        {
            if (isEmpty || image == null)
            {
                using (var fill = new SolidBrush(Color.FromArgb(18, 14, 34))) g.FillPath(fill, framePath);
                using (var dash = new Pen(Color.FromArgb(74, 62, 118), 1.4f) { DashStyle = DashStyle.Dash })
                    g.DrawPath(dash, framePath);

                string headline = isEmpty
                    ? (Chinese ? string.Format("槽位 {0} 已清空", emptySlotNumber) : string.Format("Slot {0} is empty", emptySlotNumber))
                    : (loadFailed ? (Chinese ? "无法读取此图片预览" : "Preview unavailable") : string.Empty);
                string sub = isEmpty
                    ? (Chinese ? "安装后不会显示在 Antigravity 壁纸菜单中。\n可拖入图片、点击右侧「选择图片」，或「恢复默认」。"
                               : "This slot will be hidden in Antigravity's wallpaper menu.\nDrop an image here, click Choose image, or Restore default.")
                    : (Chinese ? "请重新选择图片或恢复默认壁纸。" : "Choose another image or restore the built-in wallpaper.");

                Font hFont = StarlightPalette.Font(13f, true, Chinese);
                Font sFont = StarlightPalette.Font(9.2f, false, Chinese);
                {
                    int midY = frame.Y + frame.Height / 2;
                    TextRenderer.DrawText(g, headline, hFont, new Rectangle(frame.X + 20, midY - 40, frame.Width - 40, 30),
                        StarlightPalette.TextPrimary, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);
                    TextRenderer.DrawText(g, sub, sFont, new Rectangle(frame.X + 28, midY - 4, frame.Width - 56, 48),
                        StarlightPalette.TextSecondary, TextFormatFlags.HorizontalCenter | TextFormatFlags.WordBreak | TextFormatFlags.NoPrefix);
                }
                return;
            }

            GraphicsState state = g.Save();
            g.SetClip(framePath);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            using (var fill = new SolidBrush(Color.FromArgb(22, 18, 42))) g.FillRectangle(fill, frame);
            g.DrawImage(image, Crop(frame));

            // Pro rule-of-thirds composition guide while actively dragging
            if (pulling)
            {
                using (var guide = new Pen(Color.FromArgb(68, 255, 255, 255), 1f))
                {
                    g.DrawLine(guide, frame.X + frame.Width / 3f, frame.Y, frame.X + frame.Width / 3f, frame.Bottom);
                    g.DrawLine(guide, frame.X + frame.Width * 2 / 3f, frame.Y, frame.X + frame.Width * 2 / 3f, frame.Bottom);
                    g.DrawLine(guide, frame.X, frame.Y + frame.Height / 3f, frame.Right, frame.Y + frame.Height / 3f);
                    g.DrawLine(guide, frame.X, frame.Y + frame.Height * 2 / 3f, frame.Right, frame.Y + frame.Height * 2 / 3f);
                }
            }
            g.Restore(state);

            using (var rim = new Pen(pulling ? StarlightPalette.BorderFocus : Color.FromArgb(72, 58, 126), 1.2f))
                g.DrawPath(rim, framePath);

            // Subtle 16:9 badge bottom-right of stage
            var ratioBadge = new RectangleF(frame.Right - 48, frame.Bottom - 26, 40, 18);
            using (var rp = StarlightPalette.RoundedRect(ratioBadge, 9))
            using (var rb = new SolidBrush(Color.FromArgb(168, 14, 11, 28)))
                g.FillPath(rb, rp);
            using (var rf = new Font("Segoe UI Semibold", 7.5f))
                TextRenderer.DrawText(g, "16:9", rf, Rectangle.Round(ratioBadge), Color.FromArgb(220, 212, 248),
                    TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);
        }
    }

    protected override void OnMouseDown(MouseEventArgs e)
    {
        base.OnMouseDown(e);
        if (image == null || choice == null || e.Button != MouseButtons.Left || !Frame().Contains(e.Location)) return;
        Focus();
        last = e.Location;
        pulling = true;
        Capture = true;
        Invalidate();
    }

    protected override void OnMouseMove(MouseEventArgs e)
    {
        base.OnMouseMove(e);
        if (!pulling || image == null || choice == null) return;
        Rectangle frame = Frame();
        RectangleF crop = Crop(frame);
        double overflowX = crop.Width - frame.Width, overflowY = crop.Height - frame.Height;
        if (overflowX > 0.5) choice.X = Math.Max(0, Math.Min(1, choice.X - (e.X - last.X) / overflowX));
        if (overflowY > 0.5) choice.Y = Math.Max(0, Math.Min(1, choice.Y - (e.Y - last.Y) / overflowY));
        last = e.Location;
        Invalidate();
        if (CropChanged != null) CropChanged(this, EventArgs.Empty);
    }

    protected override void OnMouseUp(MouseEventArgs e)
    {
        base.OnMouseUp(e);
        if (e.Button == MouseButtons.Left) { Capture = false; pulling = false; Invalidate(); }
    }

    protected override void OnMouseCaptureChanged(EventArgs e)
    {
        base.OnMouseCaptureChanged(e);
        if (!Capture && pulling) { pulling = false; Invalidate(); }
    }

    protected override void OnMouseWheel(MouseEventArgs e)
    {
        base.OnMouseWheel(e);
        if (image != null && ZoomRequested != null) ZoomRequested(Math.Sign(e.Delta) * 15);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing && image != null) image.Dispose();
        base.Dispose(disposing);
    }
}
