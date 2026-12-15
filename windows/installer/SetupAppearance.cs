using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Windows.Forms;

internal sealed class StarHeroBanner : Panel
{
    private readonly Bitmap illustration;
    private Bitmap featheredArt;
    private Size cachedArtSize;
    private readonly Form owner;
    private string badgeText = "STARLIGHT SUITE · v0.3.0-rc2";
    private string titleText = "Antigravity Starlight";
    private string subtitleText = "Zero-invasive visual suite for Antigravity.";
    private bool chinese;

    public StarHeroBanner(Form form)
    {
        owner = form;
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        BackColor = Color.FromArgb(18, 13, 38);
        try { illustration = WallpaperEditor.OpenStockPreview("a-dark"); }
        catch (Exception error) { System.Diagnostics.Debug.WriteLine(error.Message); }
        MouseDown += delegate(object sender, MouseEventArgs e)
        {
            if (e.Button == MouseButtons.Left) StarlightChrome.BeginDrag(owner);
        };
    }

    public void SetCopy(string badge, string title, string subtitle, bool isChinese)
    {
        badgeText = badge;
        titleText = title;
        subtitleText = subtitle;
        chinese = isChinese;
        Invalidate();
    }

    private void EnsureFeatheredArt(int artW, int artH)
    {
        if (illustration == null || artW <= 4 || artH <= 4) return;
        if (featheredArt != null && cachedArtSize.Width == artW && cachedArtSize.Height == artH) return;
        if (featheredArt != null) { featheredArt.Dispose(); featheredArt = null; }

        int srcWidth = illustration.Width * 64 / 100;
        int srcHeight = Math.Min(illustration.Height, srcWidth * artH / Math.Max(1, artW));
        int srcX = illustration.Width - srcWidth;
        int srcY = Math.Min(illustration.Height - srcHeight, illustration.Height * 5 / 100);

        var bmp = new Bitmap(artW, artH, System.Drawing.Imaging.PixelFormat.Format32bppArgb);
        using (var gr = Graphics.FromImage(bmp))
        {
            gr.InterpolationMode = InterpolationMode.HighQualityBicubic;
            gr.DrawImage(illustration, new Rectangle(0, 0, artW, artH),
                new Rectangle(srcX, srcY, srcWidth, srcHeight), GraphicsUnit.Pixel);
        }

        // True per-pixel horizontal alpha feather (0% at left -> 100% by 46% across) so there is ZERO vertical seam
        var lockRect = new Rectangle(0, 0, artW, artH);
        var data = bmp.LockBits(lockRect, System.Drawing.Imaging.ImageLockMode.ReadWrite, System.Drawing.Imaging.PixelFormat.Format32bppArgb);
        try
        {
            int stride = data.Stride;
            byte[] pixels = new byte[stride * artH];
            System.Runtime.InteropServices.Marshal.Copy(data.Scan0, pixels, 0, pixels.Length);
            double fadeEnd = artW * 0.46;
            for (int y = 0; y < artH; y++)
            {
                int rowOffset = y * stride;
                double topFade = y < 44 ? 0.72 + 0.28 * (y / 44.0) : 1.0;
                for (int x = 0; x < artW; x++)
                {
                    double alpha = x >= fadeEnd ? 1.0 : (x / fadeEnd);
                    // Smoothstep curve for silky blend
                    alpha = alpha * alpha * (3.0 - 2.0 * alpha);
                    int idx = rowOffset + x * 4;
                    pixels[idx + 3] = (byte)Math.Max(0, Math.Min(255, (int)(pixels[idx + 3] * alpha * topFade)));
                }
            }
            System.Runtime.InteropServices.Marshal.Copy(pixels, 0, data.Scan0, pixels.Length);
        }
        finally
        {
            bmp.UnlockBits(data);
        }

        featheredArt = bmp;
        cachedArtSize = new Size(artW, artH);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        Rectangle frame = ClientRectangle;
        if (frame.Width <= 0 || frame.Height <= 0) return;

        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;

        using (var bg = new LinearGradientBrush(frame, Color.FromArgb(16, 12, 34), Color.FromArgb(30, 21, 60), 10f))
            g.FillRectangle(bg, frame);

        // Soft violet aurora glow on left
        using (var path = new GraphicsPath())
        {
            path.AddEllipse(-70, -55, 420, 270);
            using (var glow = new PathGradientBrush(path))
            {
                glow.CenterColor = Color.FromArgb(56, 139, 92, 246);
                glow.SurroundColors = new[] { Color.FromArgb(0, 139, 92, 246) };
                g.FillPath(glow, path);
            }
        }

        // Seamless alpha-feathered right-side character artwork
        if (illustration != null)
        {
            int artLeft = frame.Width * 38 / 100;
            int artW = frame.Width - artLeft;
            EnsureFeatheredArt(artW, frame.Height);
            if (featheredArt != null)
                g.DrawImageUnscaled(featheredArt, artLeft, 0);
        }

        // Subtle starlight sparkles
        StarlightPalette.DrawFourPointStar(g, 368, 40, 4.2f, 5.2f, Color.FromArgb(165, 214, 200, 255));
        StarlightPalette.DrawFourPointStar(g, 434, 132, 3.2f, 4f, Color.FromArgb(145, 253, 224, 138));
        StarlightPalette.DrawFourPointStar(g, 314, 136, 2.5f, 3f, Color.FromArgb(120, 165, 206, 255));
        using (var dot = new SolidBrush(Color.FromArgb(110, 224, 214, 255)))
        {
            g.FillEllipse(dot, 396, 88, 2.5f, 2.5f);
            g.FillEllipse(dot, 460, 56, 2f, 2f);
            g.FillEllipse(dot, 272, 34, 2f, 2f);
        }

        // Pill badge
        Font badgeFont = StarlightPalette.Font(7.8f, true, chinese);
        {
            Size badgeSize = TextRenderer.MeasureText(g, "✦  " + badgeText, badgeFont, new Size(320, 22), TextFormatFlags.NoPrefix);
            var badgeRect = new RectangleF(28, 22, badgeSize.Width + 16, 22);
            using (var bp = StarlightPalette.RoundedRect(badgeRect, 11))
            using (var bb = new SolidBrush(Color.FromArgb(160, 56, 40, 116)))
            using (var bpen = new Pen(Color.FromArgb(135, 167, 139, 250), 1f))
            {
                g.FillPath(bb, bp);
                g.DrawPath(bpen, bp);
            }
            TextRenderer.DrawText(g, "✦  " + badgeText, badgeFont, Rectangle.Round(badgeRect),
                Color.FromArgb(228, 216, 255),
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);
        }

        // Main title & subtitle
        Font titleFont = StarlightPalette.Font(chinese ? 21f : 23f, true, chinese);
        Font subFont = StarlightPalette.Font(9.5f, false, chinese);
        {
            TextRenderer.DrawText(g, titleText, titleFont, new Rectangle(26, 60, 470, 48), Color.White,
                TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);
            TextRenderer.DrawText(g, subtitleText, subFont, new Rectangle(28, 114, 460, 26), Color.FromArgb(204, 194, 236),
                TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);
        }

        // Bottom hairline divider
        using (var pen = new Pen(Color.FromArgb(62, 50, 112), 1f))
            g.DrawLine(pen, 0, frame.Height - 1, frame.Width, frame.Height - 1);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            if (featheredArt != null) featheredArt.Dispose();
            if (illustration != null) illustration.Dispose();
        }
        base.Dispose(disposing);
    }
}

internal sealed class StatusPill : Control
{
    private bool ok;
    private string label = string.Empty;

    public StatusPill()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        BackColor = StarlightPalette.Surface;
        Size = new Size(138, 22);
    }

    public void SetState(bool isOk, string text, bool chinese)
    {
        ok = isOk;
        label = text ?? string.Empty;
        Font = StarlightPalette.Font(8f, true, chinese);
        Size measured = TextRenderer.MeasureText(label, Font, new Size(240, 22), TextFormatFlags.NoPrefix);
        Width = Math.Max(78, measured.Width + 24);
        Invalidate();
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.Clear(Parent != null ? Parent.BackColor : StarlightPalette.Surface);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
        var rect = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
        using (var path = StarlightPalette.RoundedRect(rect, rect.Height / 2f))
        using (var fill = new SolidBrush(ok ? StarlightPalette.SuccessSoft : StarlightPalette.WarningSoft))
        using (var border = new Pen(ok ? Color.FromArgb(46, 130, 102) : Color.FromArgb(148, 108, 34), 1f))
        {
            g.FillPath(fill, path);
            g.DrawPath(border, path);
        }
        Color dotColor = ok ? StarlightPalette.Success : StarlightPalette.Warning;
        using (var dot = new SolidBrush(dotColor))
            g.FillEllipse(dot, 9, (Height - 6) / 2f, 6, 6);
        TextRenderer.DrawText(g, label, Font, new Rectangle(19, 0, Width - 23, Height), dotColor,
            TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);
    }
}

internal sealed partial class Setup
{
    private StarHeroBanner hero;
    private Label appLabel;
    private StatusPill appStatusPill;
    private Label componentsHeading;
    private Label componentsCount;
    private string statusEn = string.Empty;
    private string statusZh = string.Empty;
    private Icon appIcon;

    private string T(string en, string zhText) { return chinese ? zhText : en; }

    private void SetStatus(string en, string zhText)
    {
        statusEn = en;
        statusZh = zhText;
        status.Text = T(statusEn, statusZh);
    }

    private void ApplyLanguage()
    {
        chinese = language.SelectedIndex == 1;
        if (!loadingSettings) SaveStoredLanguage(chinese);

        Text = T("Antigravity Starlight Setup", "Antigravity 星穹安装向导");
        Font = StarlightPalette.Font(9.5f, false, chinese);

        hero.SetCopy(
            T("STARLIGHT SUITE · v0.3.0-rc2", "星穹视觉套件 · v0.3.0-rc2"),
            T("Antigravity Starlight", "Antigravity 星穹套件"),
            T("Zero-invasive visual suite — official app files are never modified.", "零侵入视觉美化套件，绝不修改官方程序文件。"),
            chinese);

        language.Font = StarlightPalette.Font(8.5f, true, chinese);
        language.AccessibleName = T("Installer language", "安装器语言");

        appLabel.Text = T("Antigravity executable", "Antigravity 程序路径");
        appLabel.Font = StarlightPalette.Font(9.5f, true, chinese);
        app.Font = StarlightPalette.Font(9.5f, false, chinese);
        app.Placeholder = T("Select Antigravity.exe…", "请选择 Antigravity.exe 路径…");
        app.Inner.AccessibleName = appLabel.Text;

        browse.Text = T("Browse…", "浏览…");
        browse.Font = StarlightPalette.Font(9.2f, true, chinese);

        componentsHeading.Text = T("Components", "安装组件");
        componentsHeading.Font = StarlightPalette.Font(10.5f, true, chinese);
        componentsCount.Font = StarlightPalette.Font(8.8f, false, chinese);

        minimizeBtn.AccessibleName = T("Minimize", "最小化");
        closeBtn.AccessibleName = T("Close", "关闭");

        wallpaperEditor.Text = T("Edit 4 slots…", "编辑壁纸槽位…");
        wallpaperEditor.Font = StarlightPalette.Font(8.8f, true, chinese);
        Size wpBtnSize = TextRenderer.MeasureText(wallpaperEditor.Text, wallpaperEditor.Font, new Size(220, 30), TextFormatFlags.NoPrefix);
        wallpaperEditor.Width = Math.Max(chinese ? 124 : 118, wpBtnSize.Width + 20);
        skin.RefreshActionLayout();

        skin.SetContent(T("Starlight wallpapers", "星穹壁纸"),
            T("4 wallpaper slots, GO!!! launch splash, glass & 8-state slogan", "4 个壁纸槽位、GO!!! 启动动画、磨砂界面与 8 境标语"), chinese);
        motion.SetContent(T("Animated starfield", "动态星空"),
            T("Twinkling stars, 3D helical meteors & Starburst comets", "光学闪烁星空、3D 螺旋流星雨与星爆巨彗星"), chinese);
        pet.SetContent(T("Starlight pet", "星语猫娘"),
            T("Draggable cat companion with optional gentle sounds", "可拖动猫娘桌面挂件，支持可选柔音音效"), chinese);
        effort.SetContent(T("Reasoning slider", "推理力度条"),
            T("Adjust model thinking effort directly in the model menu", "在模型菜单中直观调节思考深度"), chinese);
        zh.SetContent(T("Simplified Chinese for Antigravity", "Antigravity 简体中文汉化"),
            T("Translate Antigravity menus & UI at runtime", "为 Antigravity 菜单与界面启用实时简体中文"), chinese);

        status.Font = StarlightPalette.Font(8.8f, false, chinese);
        status.Text = T(statusEn, statusZh);

        uninstall.Text = T("Uninstall", "卸载");
        uninstall.Font = StarlightPalette.Font(9.5f, true, chinese);
        install.Text = T("✦  Install & restart", "✦  安装并重启");
        install.Font = StarlightPalette.Font(9.8f, true, chinese);

        UpdateActions();
    }

    private void UpdateDynamicIndicators(int enabledCount, bool appReady)
    {
        if (appStatusPill != null)
        {
            appStatusPill.SetState(appReady, appReady ? T("Ready", "已检测到") : T("Select exe", "未找到程序"), chinese);
            appStatusPill.Left = appStatusPill.Parent.Width - appStatusPill.Width - 16;
        }
        if (componentsCount != null)
            componentsCount.Text = chinese
                ? string.Format("已启用 {0} / 5 项", enabledCount)
                : string.Format("{0} of 5 enabled", enabledCount);
        if (skin != null)
            skin.BadgeText = BuildWallpaperSummary();
    }

    private string BuildWallpaperSummary()
    {
        var map = ActiveWallpapers();
        int custom = 0, empty = 0, renamed = 0;
        foreach (string id in new[] { "a-light", "a-dark", "b-light", "b-dark" })
        {
            WallpaperChoice c;
            if (!map.TryGetValue(id, out c) || c == null) continue;
            if (c.Removed) empty++;
            else
            {
                if (!string.IsNullOrEmpty(c.File)) custom++;
                if (!string.IsNullOrEmpty(c.Name)) renamed++;
            }
        }
        int active = 4 - empty;
        if (custom == 0 && empty == 0 && renamed == 0)
            return T("4 built-in", "4 套默认");
        var parts = new List<string>();
        if (custom > 0) parts.Add(chinese ? custom + " 自定义" : custom + " custom");
        if (renamed > 0 && custom == 0) parts.Add(chinese ? renamed + " 已改名" : renamed + " renamed");
        if (empty > 0) parts.Add(chinese ? empty + " 空位" : empty + " empty");
        if (parts.Count == 0) parts.Add(chinese ? active + "/4 启用" : active + "/4 active");
        return string.Join(" · ", parts.ToArray());
    }

    private void BuildLayout()
    {
        StartPosition = FormStartPosition.CenterScreen;
        AutoScaleDimensions = new SizeF(96, 96);
        AutoScaleMode = AutoScaleMode.Dpi;
        FormBorderStyle = FormBorderStyle.None;
        ClientSize = new Size(860, 686);
        BackColor = StarlightPalette.Canvas;
        ForeColor = StarlightPalette.TextPrimary;
        DoubleBuffered = true;
        try { appIcon = StarlightChrome.CreateAppIcon(); Icon = appIcon; } catch { }
        HandleCreated += delegate { StarlightChrome.ApplyWindowEffects(this); };

        // Hero Banner (top 166px)
        hero = new StarHeroBanner(this) { Bounds = new Rectangle(0, 0, 860, 166) };
        Controls.Add(hero);

        language.SetOptions("English", "简体中文");
        language.Bounds = new Rectangle(602, 16, 172, 30);
        language.SelectedIndexChanged += delegate { ApplyLanguage(); };
        hero.Controls.Add(language);

        minimizeBtn.Kind = StarButtonKind.Chrome;
        minimizeBtn.CornerRadius = 8;
        minimizeBtn.Glyph = StarButtonGlyph.Minimize;
        minimizeBtn.Bounds = new Rectangle(782, 16, 30, 30);
        minimizeBtn.AccessibleName = "Minimize";
        minimizeBtn.Click += delegate { WindowState = FormWindowState.Minimized; };
        hero.Controls.Add(minimizeBtn);

        closeBtn.Kind = StarButtonKind.ChromeClose;
        closeBtn.CornerRadius = 8;
        closeBtn.Glyph = StarButtonGlyph.Close;
        closeBtn.Bounds = new Rectangle(816, 16, 30, 30);
        closeBtn.AccessibleName = "Close";
        closeBtn.Click += delegate { if (!busy) Close(); };
        hero.Controls.Add(closeBtn);

        // Card 1: Application Executable Path
        var appCard = new StarCard { Bounds = new Rectangle(24, 182, 812, 86) };
        appLabel = new Label {
            AutoSize = true, UseMnemonic = false, Location = new Point(16, 12), BackColor = StarlightPalette.Surface,
            ForeColor = StarlightPalette.TextPrimary
        };
        appStatusPill = new StatusPill { Location = new Point(660, 10) };
        app.Bounds = new Rectangle(16, 40, 666, 34);
        app.TextChanged += delegate { UpdateActions(); };
        browse.Kind = StarButtonKind.Secondary;
        browse.CornerRadius = 9;
        browse.Bounds = new Rectangle(692, 40, 104, 34);
        browse.Click += delegate { BrowseForApplication(); };
        appCard.Controls.Add(appLabel);
        appCard.Controls.Add(appStatusPill);
        appCard.Controls.Add(app);
        appCard.Controls.Add(browse);
        Controls.Add(appCard);

        // Section Header: Components
        componentsHeading = new Label {
            AutoSize = true, UseMnemonic = false, Location = new Point(28, 282), BackColor = StarlightPalette.Canvas,
            ForeColor = StarlightPalette.TextPrimary
        };
        componentsCount = new Label {
            AutoSize = false, UseMnemonic = false, TextAlign = ContentAlignment.MiddleRight,
            Bounds = new Rectangle(600, 282, 234, 22), BackColor = StarlightPalette.Canvas,
            ForeColor = StarlightPalette.TextSecondary
        };
        Controls.Add(componentsHeading);
        Controls.Add(componentsCount);

        // Card 2: 5 Feature Toggle Rows
        var compCard = new StarCard { Bounds = new Rectangle(24, 310, 812, 282) };
        wallpaperEditor.Kind = StarButtonKind.AccentGhost;
        wallpaperEditor.CornerRadius = 8;
        wallpaperEditor.Size = new Size(120, 30);
        wallpaperEditor.Click += delegate { EditWallpapers(); };

        skin = new StarToggleRow(FeatureIconKind.Wallpaper, wallpaperEditor) { Bounds = new Rectangle(6, 6, 800, 54), Checked = true };
        motion = new StarToggleRow(FeatureIconKind.Starfield, null) { Bounds = new Rectangle(6, 60, 800, 54), Checked = true };
        pet = new StarToggleRow(FeatureIconKind.Pet, null) { Bounds = new Rectangle(6, 114, 800, 54), Checked = true };
        effort = new StarToggleRow(FeatureIconKind.Effort, null) { Bounds = new Rectangle(6, 168, 800, 54), Checked = true };
        zh = new StarToggleRow(FeatureIconKind.Language, null) { Bounds = new Rectangle(6, 222, 800, 54), Checked = false, ShowBottomDivider = false };

        foreach (StarToggleRow row in new[] { skin, motion, pet, effort, zh })
        {
            row.CheckedChanged += delegate { UpdateActions(); };
            compCard.Controls.Add(row);
        }
        Controls.Add(compCard);

        // Footer Bar
        var footer = new Panel { Bounds = new Rectangle(0, 604, 860, 82), BackColor = StarlightPalette.FooterBg };
        footer.Paint += delegate(object sender, PaintEventArgs e)
        {
            using (var pen = new Pen(StarlightPalette.BorderSubtle, 1f))
                e.Graphics.DrawLine(pen, 0, 0, footer.Width, 0);
        };

        progress.Bounds = new Rectangle(0, 1, 860, 4);
        progress.Visible = false;
        footer.Controls.Add(progress);

        status.Bounds = new Rectangle(26, 9, 808, 20);
        status.UseMnemonic = false;
        status.AutoEllipsis = true;
        status.ForeColor = StarlightPalette.TextSecondary;
        status.BackColor = StarlightPalette.FooterBg;
        footer.Controls.Add(status);

        uninstall.Kind = StarButtonKind.Danger;
        uninstall.CornerRadius = 9;
        uninstall.Bounds = new Rectangle(24, 34, 114, 36);
        uninstall.Click += async delegate { await RunSetup(true); };
        footer.Controls.Add(uninstall);

        install.Kind = StarButtonKind.Primary;
        install.CornerRadius = 9;
        install.Bounds = new Rectangle(638, 34, 198, 36);
        install.Click += async delegate { await RunSetup(false); };
        footer.Controls.Add(install);
        Controls.Add(footer);

        AcceptButton = install;
        FormClosing += delegate(object sender, FormClosingEventArgs args) { if (busy) args.Cancel = true; };
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        using (var pen = new Pen(Color.FromArgb(64, 52, 116), 1f))
            e.Graphics.DrawRectangle(pen, 0, 0, Width - 1, Height - 1);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing && appIcon != null) appIcon.Dispose();
        base.Dispose(disposing);
    }
}
