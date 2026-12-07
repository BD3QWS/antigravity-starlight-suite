using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Runtime.InteropServices;
using System.Windows.Forms;

internal static class StarlightPalette
{
    private static readonly Dictionary<string, Font> FontCache = new Dictionary<string, Font>();
    public static readonly Color Canvas = Color.FromArgb(14, 11, 26);
    public static readonly Color Surface = Color.FromArgb(22, 18, 41);
    public static readonly Color SurfaceHover = Color.FromArgb(30, 24, 56);
    public static readonly Color SurfaceActive = Color.FromArgb(38, 30, 72);
    public static readonly Color InputBg = Color.FromArgb(16, 12, 32);
    public static readonly Color FooterBg = Color.FromArgb(19, 15, 36);
    public static readonly Color HeaderBg = Color.FromArgb(19, 15, 36);
    public static readonly Color StageBg = Color.FromArgb(10, 8, 20);

    public static readonly Color BorderSubtle = Color.FromArgb(44, 36, 78);
    public static readonly Color BorderStrong = Color.FromArgb(67, 54, 118);
    public static readonly Color BorderFocus = Color.FromArgb(139, 92, 246);
    public static readonly Color Divider = Color.FromArgb(36, 29, 66);

    public static readonly Color AccentStart = Color.FromArgb(139, 92, 246);
    public static readonly Color AccentEnd = Color.FromArgb(99, 102, 241);
    public static readonly Color AccentHoverStart = Color.FromArgb(156, 115, 250);
    public static readonly Color AccentHoverEnd = Color.FromArgb(118, 120, 247);
    public static readonly Color AccentPressedStart = Color.FromArgb(112, 70, 214);
    public static readonly Color AccentPressedEnd = Color.FromArgb(79, 82, 209);
    public static readonly Color AccentSoft = Color.FromArgb(44, 33, 88);
    public static readonly Color AccentText = Color.FromArgb(196, 181, 253);

    public static readonly Color TextPrimary = Color.FromArgb(245, 242, 255);
    public static readonly Color TextSecondary = Color.FromArgb(168, 158, 201);
    public static readonly Color TextMuted = Color.FromArgb(117, 107, 153);

    public static readonly Color Success = Color.FromArgb(52, 211, 153);
    public static readonly Color SuccessSoft = Color.FromArgb(20, 48, 44);
    public static readonly Color Warning = Color.FromArgb(251, 191, 36);
    public static readonly Color WarningSoft = Color.FromArgb(50, 39, 20);
    public static readonly Color Danger = Color.FromArgb(251, 113, 133);
    public static readonly Color DangerSoft = Color.FromArgb(52, 22, 39);
    public static readonly Color DangerBorder = Color.FromArgb(108, 42, 72);

    public static Font Font(float size, bool bold, bool chinese)
    {
        string family = chinese ? "Microsoft YaHei UI" : (bold ? "Segoe UI Semibold" : "Segoe UI");
        FontStyle style = bold && chinese ? FontStyle.Bold : FontStyle.Regular;
        string key = family + "|" + size.ToString("0.##") + "|" + ((int)style);
        Font cached;
        if (!FontCache.TryGetValue(key, out cached))
        {
            cached = new Font(family, size, style);
            FontCache[key] = cached;
        }
        return cached;
    }

    public static GraphicsPath RoundedRect(RectangleF bounds, float radius)
    {
        var path = new GraphicsPath();
        float d = Math.Min(radius * 2f, Math.Min(bounds.Width, bounds.Height));
        if (d <= 0.5f)
        {
            path.AddRectangle(bounds);
            return path;
        }
        path.AddArc(bounds.X, bounds.Y, d, d, 180, 90);
        path.AddArc(bounds.Right - d, bounds.Y, d, d, 270, 90);
        path.AddArc(bounds.Right - d, bounds.Bottom - d, d, d, 0, 90);
        path.AddArc(bounds.X, bounds.Bottom - d, d, d, 90, 90);
        path.CloseFigure();
        return path;
    }

    public static void DrawFourPointStar(Graphics g, float cx, float cy, float rx, float ry, Color color)
    {
        using (var path = new GraphicsPath())
        using (var brush = new SolidBrush(color))
        {
            float w = rx * 0.24f;
            float h = ry * 0.24f;
            path.AddBezier(cx, cy - ry, cx + w * 0.4f, cy - h * 0.4f, cx + w * 0.4f, cy - h * 0.4f, cx + rx, cy);
            path.AddBezier(cx + rx, cy, cx + w * 0.4f, cy + h * 0.4f, cx + w * 0.4f, cy + h * 0.4f, cx, cy + ry);
            path.AddBezier(cx, cy + ry, cx - w * 0.4f, cy + h * 0.4f, cx - w * 0.4f, cy + h * 0.4f, cx - rx, cy);
            path.AddBezier(cx - rx, cy, cx - w * 0.4f, cy - h * 0.4f, cx - w * 0.4f, cy - h * 0.4f, cx, cy - ry);
            path.CloseFigure();
            g.FillPath(brush, path);
        }
    }
}

internal static class StarlightChrome
{
    private const int WM_NCLBUTTONDOWN = 0xA1;
    private const int HTCAPTION = 0x2;
    private const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
    private const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
    private const int DWMWA_BORDER_COLOR = 34;
    private const int DWMWCP_ROUND = 2;
    private const int EM_SETCUEBANNER = 0x1501;

    [DllImport("user32.dll")]
    private static extern bool ReleaseCapture();

    [DllImport("user32.dll")]
    private static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, string lParam);

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

    [DllImport("user32.dll")]
    private static extern bool DestroyIcon(IntPtr hIcon);

    public static void BeginDrag(Form form)
    {
        if (form == null || form.IsDisposed) return;
        ReleaseCapture();
        SendMessage(form.Handle, WM_NCLBUTTONDOWN, (IntPtr)HTCAPTION, IntPtr.Zero);
    }

    public static void ApplyWindowEffects(Form form)
    {
        if (form == null || !form.IsHandleCreated) return;
        try
        {
            int dark = 1;
            DwmSetWindowAttribute(form.Handle, DWMWA_USE_IMMERSIVE_DARK_MODE, ref dark, sizeof(int));
            int round = DWMWCP_ROUND;
            DwmSetWindowAttribute(form.Handle, DWMWA_WINDOW_CORNER_PREFERENCE, ref round, sizeof(int));
            // BGR for #4C3889 subtle starlight border
            int borderColor = 0x0089384C;
            DwmSetWindowAttribute(form.Handle, DWMWA_BORDER_COLOR, ref borderColor, sizeof(int));
        }
        catch { }
    }

    public static void SetPlaceholder(TextBox box, string text)
    {
        if (box == null || !box.IsHandleCreated) return;
        try { SendMessage(box.Handle, EM_SETCUEBANNER, (IntPtr)1, text ?? string.Empty); }
        catch { }
    }

    public static Icon CreateAppIcon()
    {
        using (var bmp = new Bitmap(64, 64))
        using (var g = Graphics.FromImage(bmp))
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.Clear(Color.Transparent);
            using (var bgPath = StarlightPalette.RoundedRect(new RectangleF(3, 3, 58, 58), 16))
            using (var bgBrush = new LinearGradientBrush(new Rectangle(3, 3, 58, 58),
                Color.FromArgb(44, 29, 92), Color.FromArgb(18, 13, 40), 45f))
            using (var border = new Pen(Color.FromArgb(164, 134, 252), 2.2f))
            {
                g.FillPath(bgBrush, bgPath);
                g.DrawPath(border, bgPath);
            }
            StarlightPalette.DrawFourPointStar(g, 32, 32, 20, 24, Color.FromArgb(212, 194, 255));
            StarlightPalette.DrawFourPointStar(g, 32, 32, 11, 13, Color.White);
            StarlightPalette.DrawFourPointStar(g, 46, 17, 5.5f, 6.5f, Color.FromArgb(255, 226, 138));
            IntPtr hIcon = bmp.GetHicon();
            try
            {
                using (var temp = Icon.FromHandle(hIcon))
                    return (Icon)temp.Clone();
            }
            finally
            {
                DestroyIcon(hIcon);
            }
        }
    }
}

internal enum StarButtonKind
{
    Primary,
    Secondary,
    AccentGhost,
    Ghost,
    Danger,
    Chrome,
    ChromeClose
}

internal enum StarButtonGlyph
{
    None,
    Minimize,
    Close,
    Minus,
    Plus
}

internal sealed class StarButton : Control, IButtonControl
{
    private StarButtonKind kind = StarButtonKind.Secondary;
    private StarButtonGlyph glyph = StarButtonGlyph.None;
    private int cornerRadius = 9;
    private bool hovered;
    private bool pressed;
    private DialogResult dialogResult = DialogResult.None;

    public StarButtonKind Kind
    {
        get { return kind; }
        set { kind = value; Invalidate(); }
    }

    public StarButtonGlyph Glyph
    {
        get { return glyph; }
        set { glyph = value; Invalidate(); }
    }

    public int CornerRadius
    {
        get { return cornerRadius; }
        set { cornerRadius = value; Invalidate(); }
    }

    public DialogResult DialogResult
    {
        get { return dialogResult; }
        set { dialogResult = value; }
    }

    public void NotifyDefault(bool value) { }

    public void PerformClick()
    {
        TriggerClick();
    }

    public StarButton()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint | ControlStyles.Selectable |
            ControlStyles.SupportsTransparentBackColor, true);
        BackColor = Color.Transparent;
        Cursor = Cursors.Hand;
        TabStop = true;
        Size = new Size(110, 34);
    }

    protected override void OnTextChanged(EventArgs e)
    {
        base.OnTextChanged(e);
        AccessibleName = Text;
        Invalidate();
    }

    protected override void OnEnabledChanged(EventArgs e)
    {
        base.OnEnabledChanged(e);
        Cursor = Enabled ? Cursors.Hand : Cursors.Default;
        if (!Enabled) hovered = pressed = false;
        Invalidate();
    }

    protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); hovered = true; Invalidate(); }
    protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); hovered = false; pressed = false; Invalidate(); }
    protected override void OnMouseDown(MouseEventArgs e)
    {
        base.OnMouseDown(e);
        if (e.Button == MouseButtons.Left && Enabled) { Focus(); pressed = true; Invalidate(); }
    }
    protected override void OnMouseUp(MouseEventArgs e)
    {
        base.OnMouseUp(e);
        bool wasPressed = pressed;
        pressed = false;
        Invalidate();
        if (wasPressed && Enabled && e.Button == MouseButtons.Left && ClientRectangle.Contains(e.Location))
            TriggerClick();
    }

    protected override void OnKeyDown(KeyEventArgs e)
    {
        base.OnKeyDown(e);
        if (Enabled && (e.KeyCode == Keys.Space || e.KeyCode == Keys.Enter))
        {
            e.Handled = true;
            TriggerClick();
        }
    }

    protected override void OnGotFocus(EventArgs e) { base.OnGotFocus(e); Invalidate(); }
    protected override void OnLostFocus(EventArgs e) { base.OnLostFocus(e); Invalidate(); }

    public void TriggerClick()
    {
        if (!Enabled) return;
        OnClick(EventArgs.Empty);
        if (dialogResult != DialogResult.None)
        {
            Form owner = FindForm();
            if (owner != null) owner.DialogResult = dialogResult;
        }
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;

        var rect = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
        if (rect.Width <= 2 || rect.Height <= 2) return;

        using (var path = StarlightPalette.RoundedRect(rect, cornerRadius))
        {
            Color textColor = StarlightPalette.TextPrimary;
            Color borderColor = Color.Transparent;

            if (!Enabled)
            {
                using (var br = new SolidBrush(Color.FromArgb(26, 22, 46))) g.FillPath(br, path);
                borderColor = Color.FromArgb(44, 37, 74);
                textColor = Color.FromArgb(95, 86, 128);
            }
            else if (kind == StarButtonKind.Primary)
            {
                Color c1 = pressed ? StarlightPalette.AccentPressedStart : (hovered ? StarlightPalette.AccentHoverStart : StarlightPalette.AccentStart);
                Color c2 = pressed ? StarlightPalette.AccentPressedEnd : (hovered ? StarlightPalette.AccentHoverEnd : StarlightPalette.AccentEnd);
                using (var br = new LinearGradientBrush(Rectangle.Round(rect), c1, c2, 18f))
                    g.FillPath(br, path);
                borderColor = hovered ? Color.FromArgb(196, 178, 255) : Color.FromArgb(164, 134, 255);
                textColor = Color.White;
            }
            else if (kind == StarButtonKind.Secondary)
            {
                Color fill = pressed ? StarlightPalette.SurfaceActive : (hovered ? Color.FromArgb(40, 32, 74) : Color.FromArgb(29, 23, 54));
                using (var br = new SolidBrush(fill)) g.FillPath(br, path);
                borderColor = hovered ? Color.FromArgb(118, 94, 198) : StarlightPalette.BorderStrong;
                textColor = StarlightPalette.TextPrimary;
            }
            else if (kind == StarButtonKind.AccentGhost)
            {
                Color fill = pressed ? Color.FromArgb(62, 46, 122) : (hovered ? Color.FromArgb(52, 38, 104) : Color.FromArgb(37, 28, 74));
                using (var br = new SolidBrush(fill)) g.FillPath(br, path);
                borderColor = hovered ? Color.FromArgb(148, 118, 245) : Color.FromArgb(88, 66, 160);
                textColor = Color.FromArgb(228, 218, 255);
            }
            else if (kind == StarButtonKind.Danger)
            {
                Color fill = pressed ? Color.FromArgb(84, 30, 52) : (hovered ? Color.FromArgb(66, 25, 45) : Color.FromArgb(38, 19, 34));
                using (var br = new SolidBrush(fill)) g.FillPath(br, path);
                borderColor = hovered ? StarlightPalette.Danger : StarlightPalette.DangerBorder;
                textColor = hovered ? Color.FromArgb(255, 196, 206) : Color.FromArgb(248, 148, 166);
            }
            else if (kind == StarButtonKind.Chrome)
            {
                Color fill = pressed ? Color.FromArgb(220, 44, 34, 82)
                    : (hovered ? Color.FromArgb(215, 36, 28, 68) : Color.FromArgb(172, 16, 12, 34));
                using (var br = new SolidBrush(fill)) g.FillPath(br, path);
                borderColor = hovered ? Color.FromArgb(136, 112, 212) : Color.FromArgb(84, 68, 140);
                textColor = hovered ? Color.White : Color.FromArgb(228, 222, 250);
            }
            else if (kind == StarButtonKind.ChromeClose)
            {
                Color fill = pressed ? Color.FromArgb(220, 180, 42, 66)
                    : (hovered ? Color.FromArgb(232, 220, 56, 82) : Color.FromArgb(172, 16, 12, 34));
                using (var br = new SolidBrush(fill)) g.FillPath(br, path);
                borderColor = hovered ? Color.FromArgb(255, 130, 150) : Color.FromArgb(84, 68, 140);
                textColor = hovered ? Color.White : Color.FromArgb(228, 222, 250);
            }
            else
            {
                if (hovered || pressed)
                {
                    Color fill = pressed ? Color.FromArgb(44, 35, 82) : Color.FromArgb(32, 25, 62);
                    using (var br = new SolidBrush(fill)) g.FillPath(br, path);
                    borderColor = StarlightPalette.BorderSubtle;
                }
                textColor = hovered ? StarlightPalette.TextPrimary : StarlightPalette.TextSecondary;
            }

            if (borderColor != Color.Transparent)
            {
                using (var pen = new Pen(borderColor, 1f)) g.DrawPath(pen, path);
            }

            if (Focused && Enabled)
            {
                var focusRect = new RectangleF(1.5f, 1.5f, Width - 3.5f, Height - 3.5f);
                using (var focusPath = StarlightPalette.RoundedRect(focusRect, Math.Max(4, cornerRadius - 1)))
                using (var focusPen = new Pen(Color.FromArgb(190, 196, 181, 253), 1.4f))
                    g.DrawPath(focusPen, focusPath);
            }

            if (glyph != StarButtonGlyph.None)
            {
                DrawGlyph(g, textColor);
            }
            else
            {
                TextRenderer.DrawText(g, Text, Font, ClientRectangle, textColor,
                    TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter |
                    TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);
            }
        }
    }

    private void DrawGlyph(Graphics g, Color color)
    {
        float cx = Width / 2f;
        float cy = Height / 2f;
        using (var pen = new Pen(color, 1.5f))
        {
            pen.StartCap = LineCap.Round;
            pen.EndCap = LineCap.Round;
            if (glyph == StarButtonGlyph.Minimize)
            {
                float y = (float)Math.Floor(cy) + 0.5f;
                g.DrawLine(pen, cx - 5f, y, cx + 5f, y);
            }
            else if (glyph == StarButtonGlyph.Close)
            {
                g.DrawLine(pen, cx - 4.2f, cy - 4.2f, cx + 4.2f, cy + 4.2f);
                g.DrawLine(pen, cx + 4.2f, cy - 4.2f, cx - 4.2f, cy + 4.2f);
            }
            else if (glyph == StarButtonGlyph.Minus)
            {
                float y = (float)Math.Floor(cy) + 0.5f;
                g.DrawLine(pen, cx - 4.5f, y, cx + 4.5f, y);
            }
            else if (glyph == StarButtonGlyph.Plus)
            {
                float x = (float)Math.Floor(cx) + 0.5f;
                float y = (float)Math.Floor(cy) + 0.5f;
                g.DrawLine(pen, x - 4.5f, y, x + 4.5f, y);
                g.DrawLine(pen, x, y - 4.5f, x, y + 4.5f);
            }
        }
    }
}

internal sealed class StarCard : Panel
{
    public int CornerRadius { get; set; }
    public Color FillColor { get; set; }
    public Color BorderColor { get; set; }

    public StarCard()
    {
        CornerRadius = 14;
        FillColor = StarlightPalette.Surface;
        BorderColor = StarlightPalette.BorderSubtle;
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        BackColor = StarlightPalette.Canvas;
    }

    protected override void OnPaintBackground(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.Clear(Parent != null ? Parent.BackColor : StarlightPalette.Canvas);
        if (Width < 12 || Height < 12) return;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        var rect = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
        using (var path = StarlightPalette.RoundedRect(rect, CornerRadius))
        using (var fill = new SolidBrush(FillColor))
        using (var border = new Pen(BorderColor, 1f))
        {
            g.FillPath(fill, path);
            g.DrawPath(border, path);
        }
        using (var gloss = new Pen(Color.FromArgb(18, 255, 255, 255), 1f))
            g.DrawLine(gloss, CornerRadius, 1.5f, Width - CornerRadius, 1.5f);
    }
}

internal sealed class StarTextBox : Control
{
    private readonly TextBox inner = new TextBox();
    private string placeholder = string.Empty;

    public TextBox Inner { get { return inner; } }

    public override string Text
    {
        get { return inner.Text; }
        set { inner.Text = value ?? string.Empty; }
    }

    public bool ReadOnly
    {
        get { return inner.ReadOnly; }
        set { inner.ReadOnly = value; }
    }

    public int MaxLength
    {
        get { return inner.MaxLength; }
        set { inner.MaxLength = value; }
    }

    public string Placeholder
    {
        get { return placeholder; }
        set
        {
            placeholder = value ?? string.Empty;
            StarlightChrome.SetPlaceholder(inner, placeholder);
        }
    }

    public StarTextBox()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        BackColor = StarlightPalette.Surface;
        Height = 36;
        inner.BorderStyle = BorderStyle.None;
        inner.BackColor = StarlightPalette.InputBg;
        inner.ForeColor = StarlightPalette.TextPrimary;
        inner.HandleCreated += delegate { StarlightChrome.SetPlaceholder(inner, placeholder); };
        inner.GotFocus += delegate { Invalidate(); };
        inner.LostFocus += delegate { Invalidate(); };
        inner.TextChanged += delegate { OnTextChanged(EventArgs.Empty); };
        Controls.Add(inner);
        Cursor = Cursors.IBeam;
        Click += delegate { inner.Focus(); };
    }

    protected override void OnFontChanged(EventArgs e)
    {
        base.OnFontChanged(e);
        inner.Font = Font;
        LayoutInner();
    }

    protected override void OnResize(EventArgs e)
    {
        base.OnResize(e);
        LayoutInner();
    }

    private void LayoutInner()
    {
        int innerH = Math.Max(16, inner.PreferredHeight);
        int top = Math.Max(4, (Height - innerH) / 2);
        inner.SetBounds(11, top, Math.Max(20, Width - 22), innerH);
    }

    protected override void OnEnabledChanged(EventArgs e)
    {
        base.OnEnabledChanged(e);
        inner.Enabled = Enabled;
        inner.ForeColor = Enabled ? StarlightPalette.TextPrimary : StarlightPalette.TextMuted;
        Invalidate();
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.Clear(Parent != null ? Parent.BackColor : StarlightPalette.Surface);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        var rect = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
        using (var path = StarlightPalette.RoundedRect(rect, 9))
        using (var fill = new SolidBrush(Enabled ? StarlightPalette.InputBg : Color.FromArgb(20, 16, 36)))
        using (var border = new Pen(inner.Focused ? StarlightPalette.BorderFocus : StarlightPalette.BorderStrong, inner.Focused ? 1.5f : 1f))
        {
            g.FillPath(fill, path);
            g.DrawPath(border, path);
        }
    }
}

internal sealed class SegmentedToggle : Control
{
    private string leftText = "English";
    private string rightText = "简体中文";
    private int selectedIndex;
    private int hoverIndex = -1;

    public event EventHandler SelectedIndexChanged;

    public int SelectedIndex
    {
        get { return selectedIndex; }
        set
        {
            int next = value == 1 ? 1 : 0;
            if (selectedIndex == next) return;
            selectedIndex = next;
            Invalidate();
            if (SelectedIndexChanged != null) SelectedIndexChanged(this, EventArgs.Empty);
        }
    }

    public SegmentedToggle()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint | ControlStyles.Selectable |
            ControlStyles.SupportsTransparentBackColor, true);
        BackColor = Color.Transparent;
        Cursor = Cursors.Hand;
        TabStop = true;
        Size = new Size(164, 30);
    }

    public void SetOptions(string first, string second)
    {
        leftText = first ?? string.Empty;
        rightText = second ?? string.Empty;
        Invalidate();
    }

    protected override void OnMouseMove(MouseEventArgs e)
    {
        base.OnMouseMove(e);
        int idx = e.X < Width / 2 ? 0 : 1;
        if (hoverIndex != idx) { hoverIndex = idx; Invalidate(); }
    }

    protected override void OnMouseLeave(EventArgs e)
    {
        base.OnMouseLeave(e);
        hoverIndex = -1;
        Invalidate();
    }

    protected override void OnMouseDown(MouseEventArgs e)
    {
        base.OnMouseDown(e);
        if (!Enabled || e.Button != MouseButtons.Left) return;
        Focus();
        SelectedIndex = e.X < Width / 2 ? 0 : 1;
    }

    protected override void OnKeyDown(KeyEventArgs e)
    {
        base.OnKeyDown(e);
        if (!Enabled) return;
        if (e.KeyCode == Keys.Left) { SelectedIndex = 0; e.Handled = true; }
        else if (e.KeyCode == Keys.Right) { SelectedIndex = 1; e.Handled = true; }
        else if (e.KeyCode == Keys.Space || e.KeyCode == Keys.Enter) { SelectedIndex = selectedIndex == 0 ? 1 : 0; e.Handled = true; }
    }

    protected override void OnGotFocus(EventArgs e) { base.OnGotFocus(e); Invalidate(); }
    protected override void OnLostFocus(EventArgs e) { base.OnLostFocus(e); Invalidate(); }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;

        var outer = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
        float radius = outer.Height / 2f;
        using (var path = StarlightPalette.RoundedRect(outer, radius))
        using (var fill = new SolidBrush(Color.FromArgb(208, 16, 12, 34)))
        using (var border = new Pen(Focused ? StarlightPalette.BorderFocus : Color.FromArgb(90, 74, 152), 1f))
        {
            g.FillPath(fill, path);
            g.DrawPath(border, path);
        }

        float pad = 3f;
        float half = (Width - pad * 2f) / 2f;
        var leftRect = new RectangleF(pad, pad, half, Height - pad * 2f);
        var rightRect = new RectangleF(pad + half, pad, half, Height - pad * 2f);
        var activeRect = selectedIndex == 0 ? leftRect : rightRect;

        using (var pill = StarlightPalette.RoundedRect(activeRect, activeRect.Height / 2f))
        using (var pillFill = new LinearGradientBrush(Rectangle.Round(activeRect),
            Enabled ? StarlightPalette.AccentStart : Color.FromArgb(72, 60, 114),
            Enabled ? StarlightPalette.AccentEnd : Color.FromArgb(60, 52, 96), 15f))
        {
            g.FillPath(pillFill, pill);
        }

        if (Enabled && hoverIndex >= 0 && hoverIndex != selectedIndex)
        {
            var hoverRect = hoverIndex == 0 ? leftRect : rightRect;
            using (var hp = StarlightPalette.RoundedRect(hoverRect, hoverRect.Height / 2f))
            using (var hb = new SolidBrush(Color.FromArgb(30, 255, 255, 255)))
                g.FillPath(hb, hp);
        }

        Color leftColor = selectedIndex == 0 ? Color.White : (hoverIndex == 0 ? StarlightPalette.TextPrimary : StarlightPalette.TextSecondary);
        Color rightColor = selectedIndex == 1 ? Color.White : (hoverIndex == 1 ? StarlightPalette.TextPrimary : StarlightPalette.TextSecondary);
        if (!Enabled) leftColor = rightColor = StarlightPalette.TextMuted;

        TextRenderer.DrawText(g, leftText, Font, Rectangle.Round(leftRect), leftColor,
            TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix | TextFormatFlags.NoPadding);
        TextRenderer.DrawText(g, rightText, Font, Rectangle.Round(rightRect), rightColor,
            TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix | TextFormatFlags.NoPadding);
    }
}

internal enum FeatureIconKind
{
    Wallpaper,
    Starfield,
    Pet,
    Effort,
    Language
}

internal sealed class StarToggleRow : Control
{
    private bool isChecked = true;
    private bool hovered;
    private string title = string.Empty;
    private string description = string.Empty;
    private string badgeText = string.Empty;
    private bool showBottomDivider = true;
    private FeatureIconKind iconKind;
    private StarButton actionButton;
    private Font titleFont;
    private Font descFont;
    private Font badgeFont;

    public event EventHandler CheckedChanged;

    public bool Checked
    {
        get { return isChecked; }
        set
        {
            if (isChecked == value) return;
            isChecked = value;
            Invalidate();
            if (CheckedChanged != null) CheckedChanged(this, EventArgs.Empty);
        }
    }

    public bool ShowBottomDivider
    {
        get { return showBottomDivider; }
        set { showBottomDivider = value; Invalidate(); }
    }

    public string BadgeText
    {
        get { return badgeText; }
        set { badgeText = value ?? string.Empty; Invalidate(); }
    }

    public StarToggleRow(FeatureIconKind icon, StarButton action)
    {
        iconKind = icon;
        actionButton = action;
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint | ControlStyles.Selectable, true);
        BackColor = StarlightPalette.Surface;
        Cursor = Cursors.Hand;
        TabStop = true;
        Height = 52;
        if (actionButton != null)
        {
            Controls.Add(actionButton);
            LayoutAction();
        }
    }

    public void SetContent(string newTitle, string newDescription, bool chinese)
    {
        title = newTitle ?? string.Empty;
        description = newDescription ?? string.Empty;
        AccessibleName = title;
        AccessibleDescription = description;
        titleFont = StarlightPalette.Font(10f, true, chinese);
        descFont = StarlightPalette.Font(8.75f, false, chinese);
        badgeFont = StarlightPalette.Font(8f, true, chinese);
        Invalidate();
    }

    protected override void OnResize(EventArgs e)
    {
        base.OnResize(e);
        LayoutAction();
    }

    public void RefreshActionLayout()
    {
        LayoutAction();
        Invalidate();
    }

    private void LayoutAction()
    {
        if (actionButton == null) return;
        int switchSpace = 66;
        actionButton.SetBounds(Width - switchSpace - actionButton.Width - 10, (Height - actionButton.Height) / 2,
            actionButton.Width, actionButton.Height);
    }

    protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); hovered = true; Invalidate(); }
    protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); hovered = false; Invalidate(); }
    protected override void OnMouseDown(MouseEventArgs e)
    {
        base.OnMouseDown(e);
        if (!Enabled || e.Button != MouseButtons.Left) return;
        Focus();
        Checked = !Checked;
    }

    protected override void OnKeyDown(KeyEventArgs e)
    {
        base.OnKeyDown(e);
        if (Enabled && (e.KeyCode == Keys.Space || e.KeyCode == Keys.Enter))
        {
            e.Handled = true;
            Checked = !Checked;
        }
    }

    protected override void OnGotFocus(EventArgs e) { base.OnGotFocus(e); Invalidate(); }
    protected override void OnLostFocus(EventArgs e) { base.OnLostFocus(e); Invalidate(); }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.Clear(StarlightPalette.Surface);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;

        if (hovered && Enabled)
        {
            var bgRect = new RectangleF(4, 2, Width - 8, Height - 5);
            using (var bgPath = StarlightPalette.RoundedRect(bgRect, 9))
            using (var br = new SolidBrush(StarlightPalette.SurfaceHover))
                g.FillPath(br, bgPath);
        }

        if (Focused && Enabled)
        {
            var focusRect = new RectangleF(4.5f, 2.5f, Width - 9f, Height - 6f);
            using (var fp = StarlightPalette.RoundedRect(focusRect, 9))
            using (var pen = new Pen(Color.FromArgb(140, 167, 139, 250), 1.2f))
                g.DrawPath(pen, fp);
        }

        // Icon badge
        var iconRect = new RectangleF(14, (Height - 34) / 2f, 34, 34);
        using (var ip = StarlightPalette.RoundedRect(iconRect, 9))
        using (var ib = new SolidBrush(isChecked ? Color.FromArgb(44, 33, 88) : Color.FromArgb(29, 24, 52)))
        using (var ipen = new Pen(isChecked ? Color.FromArgb(92, 68, 168) : Color.FromArgb(48, 40, 82), 1f))
        {
            g.FillPath(ib, ip);
            g.DrawPath(ipen, ip);
        }
        DrawIcon(g, iconRect, isChecked ? StarlightPalette.AccentText : StarlightPalette.TextMuted);

        int rightLimit = Width - 68;
        if (actionButton != null) rightLimit = Math.Min(rightLimit, actionButton.Left - 12);

        Font tf = titleFont ?? Font;
        Font df = descFont ?? Font;
        Font bf = badgeFont ?? Font;

        int textX = 60;
        int titleY = 6;
        Size titleSize = TextRenderer.MeasureText(g, title, tf, new Size(Math.Max(60, rightLimit - textX), 22), TextFormatFlags.NoPrefix);
        var titleRect = new Rectangle(textX, titleY, Math.Min(titleSize.Width + 2, Math.Max(40, rightLimit - textX)), 22);
        TextRenderer.DrawText(g, title, tf, titleRect,
            Enabled ? (isChecked ? StarlightPalette.TextPrimary : Color.FromArgb(196, 188, 224)) : StarlightPalette.TextMuted,
            TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);

        if (!string.IsNullOrEmpty(badgeText))
        {
            Size bs = TextRenderer.MeasureText(g, badgeText, bf, new Size(200, 18), TextFormatFlags.NoPrefix);
            int bx = titleRect.Right + 8;
            int bw = bs.Width + 10;
            if (bx + bw <= rightLimit)
            {
                var pill = new RectangleF(bx, titleY + 2, bw, 18);
                using (var pp = StarlightPalette.RoundedRect(pill, 9))
                using (var pb = new SolidBrush(isChecked ? Color.FromArgb(49, 36, 98) : Color.FromArgb(32, 26, 56)))
                using (var ppen = new Pen(isChecked ? Color.FromArgb(98, 74, 178) : Color.FromArgb(56, 46, 94), 1f))
                {
                    g.FillPath(pb, pp);
                    g.DrawPath(ppen, pp);
                }
                TextRenderer.DrawText(g, badgeText, bf, Rectangle.Round(pill),
                    isChecked ? Color.FromArgb(218, 206, 255) : StarlightPalette.TextMuted,
                    TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);
            }
        }

        var descRect = new Rectangle(textX, 27, Math.Max(40, rightLimit - textX), 22);
        TextRenderer.DrawText(g, description, df, descRect,
            Enabled ? StarlightPalette.TextSecondary : StarlightPalette.TextMuted,
            TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);

        // Toggle switch
        var swRect = new RectangleF(Width - 56, (Height - 22) / 2f, 42, 22);
        using (var sp = StarlightPalette.RoundedRect(swRect, 11))
        {
            if (isChecked)
            {
                using (var sb = new LinearGradientBrush(Rectangle.Round(swRect),
                    Enabled ? StarlightPalette.AccentStart : Color.FromArgb(72, 60, 114),
                    Enabled ? StarlightPalette.AccentEnd : Color.FromArgb(62, 54, 98), 0f))
                    g.FillPath(sb, sp);
            }
            else
            {
                using (var sb = new SolidBrush(Color.FromArgb(40, 33, 69))) g.FillPath(sb, sp);
                using (var spen = new Pen(Color.FromArgb(68, 56, 112), 1f)) g.DrawPath(spen, sp);
            }
        }
        float thumbX = isChecked ? swRect.Right - 19 : swRect.X + 3;
        using (var tb = new SolidBrush(Enabled ? Color.White : Color.FromArgb(148, 140, 178)))
            g.FillEllipse(tb, thumbX, swRect.Y + 3, 16, 16);

        if (showBottomDivider)
        {
            using (var pen = new Pen(StarlightPalette.Divider, 1f))
                g.DrawLine(pen, 14, Height - 1, Width - 14, Height - 1);
        }
    }

    private void DrawIcon(Graphics g, RectangleF box, Color color)
    {
        float cx = box.X + box.Width / 2f;
        float cy = box.Y + box.Height / 2f;
        using (var pen = new Pen(color, 1.55f))
        using (var brush = new SolidBrush(color))
        {
            pen.StartCap = pen.EndCap = LineCap.Round;
            pen.LineJoin = LineJoin.Round;
            if (iconKind == FeatureIconKind.Wallpaper)
            {
                using (var frame = StarlightPalette.RoundedRect(new RectangleF(cx - 8, cy - 6.5f, 16, 13), 2.5f))
                    g.DrawPath(pen, frame);
                g.DrawLines(pen, new[] {
                    new PointF(cx - 6.5f, cy + 4.5f),
                    new PointF(cx - 2f, cy + 0.5f),
                    new PointF(cx + 1.5f, cy + 3f),
                    new PointF(cx + 4.5f, cy - 0.5f),
                    new PointF(cx + 7f, cy + 4.5f)
                });
                g.FillEllipse(brush, cx - 4.8f, cy - 4.2f, 2.8f, 2.8f);
            }
            else if (iconKind == FeatureIconKind.Starfield)
            {
                StarlightPalette.DrawFourPointStar(g, cx - 1.5f, cy - 0.5f, 6.5f, 7.5f, color);
                StarlightPalette.DrawFourPointStar(g, cx + 6f, cy - 5.5f, 3f, 3.5f, color);
                g.FillEllipse(brush, cx + 4.5f, cy + 4.2f, 2.4f, 2.4f);
            }
            else if (iconKind == FeatureIconKind.Pet)
            {
                // Minimal cat face silhouette
                var pts = new[] {
                    new PointF(cx - 6.5f, cy - 1f),
                    new PointF(cx - 6.5f, cy - 7f),
                    new PointF(cx - 2.2f, cy - 4.2f),
                    new PointF(cx + 2.2f, cy - 4.2f),
                    new PointF(cx + 6.5f, cy - 7f),
                    new PointF(cx + 6.5f, cy - 1f)
                };
                g.DrawLines(pen, pts);
                g.DrawArc(pen, cx - 6.5f, cy - 5.5f, 13, 12, 0, 180);
                g.FillEllipse(brush, cx - 3.3f, cy - 0.8f, 2f, 2f);
                g.FillEllipse(brush, cx + 1.3f, cy - 0.8f, 2f, 2f);
            }
            else if (iconKind == FeatureIconKind.Effort)
            {
                g.DrawLine(pen, cx - 7, cy - 4, cx + 7, cy - 4);
                g.DrawLine(pen, cx - 7, cy + 4, cx + 7, cy + 4);
                g.FillEllipse(brush, cx + 1, cy - 6.5f, 5, 5);
                g.FillEllipse(brush, cx - 5, cy + 1.5f, 5, 5);
            }
            else
            {
                g.DrawEllipse(pen, cx - 7, cy - 7, 14, 14);
                g.DrawEllipse(pen, cx - 3.2f, cy - 7, 6.4f, 14);
                g.DrawLine(pen, cx - 6.8f, cy, cx + 6.8f, cy);
            }
        }
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
    }
}

internal sealed class StarProgressBar : Control
{
    private readonly Timer timer = new Timer { Interval = 24 };
    private float phase;

    public StarProgressBar()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        BackColor = StarlightPalette.FooterBg;
        Height = 4;
        timer.Tick += delegate
        {
            phase += 0.032f;
            if (phase > 1.35f) phase = -0.35f;
            Invalidate();
        };
    }

    protected override void OnVisibleChanged(EventArgs e)
    {
        base.OnVisibleChanged(e);
        if (Visible) { phase = -0.35f; timer.Start(); }
        else timer.Stop();
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.Clear(Color.FromArgb(34, 27, 62));
        if (Width <= 4) return;
        float barW = Width * 0.34f;
        float x = phase * Width;
        var rect = new RectangleF(x, 0, barW, Height);
        using (var brush = new LinearGradientBrush(rect, Color.FromArgb(0, 139, 92, 246), Color.FromArgb(0, 99, 102, 241), 0f))
        {
            var blend = new ColorBlend(3);
            blend.Colors = new[] {
                Color.FromArgb(0, 139, 92, 246),
                Color.FromArgb(255, 192, 168, 255),
                Color.FromArgb(0, 99, 102, 241)
            };
            blend.Positions = new[] { 0f, 0.5f, 1f };
            brush.InterpolationColors = blend;
            g.FillRectangle(brush, rect);
        }
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) timer.Dispose();
        base.Dispose(disposing);
    }
}

internal sealed class StarSlider : Control
{
    private int minimum = 100;
    private int maximum = 400;
    private int val = 100;
    private bool dragging;
    private bool hovered;

    public event EventHandler ValueChanged;

    public int Minimum { get { return minimum; } set { minimum = value; Invalidate(); } }
    public int Maximum { get { return maximum; } set { maximum = value; Invalidate(); } }

    public int Value
    {
        get { return val; }
        set
        {
            int clamped = Math.Max(minimum, Math.Min(maximum, value));
            if (val == clamped) return;
            val = clamped;
            Invalidate();
            if (ValueChanged != null) ValueChanged(this, EventArgs.Empty);
        }
    }

    public StarSlider()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint | ControlStyles.Selectable, true);
        BackColor = StarlightPalette.Surface;
        Cursor = Cursors.Hand;
        TabStop = true;
        Size = new Size(200, 28);
    }

    private void SetFromX(int x)
    {
        int pad = 10;
        int span = Math.Max(1, Width - pad * 2);
        double ratio = Math.Max(0, Math.Min(1, (double)(x - pad) / span));
        Value = (int)Math.Round(minimum + ratio * (maximum - minimum));
    }

    protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); hovered = true; Invalidate(); }
    protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); hovered = false; Invalidate(); }
    protected override void OnMouseDown(MouseEventArgs e)
    {
        base.OnMouseDown(e);
        if (!Enabled || e.Button != MouseButtons.Left) return;
        Focus();
        dragging = true;
        Capture = true;
        SetFromX(e.X);
    }
    protected override void OnMouseMove(MouseEventArgs e)
    {
        base.OnMouseMove(e);
        if (dragging && Enabled) SetFromX(e.X);
    }
    protected override void OnMouseUp(MouseEventArgs e)
    {
        base.OnMouseUp(e);
        if (e.Button == MouseButtons.Left) { dragging = false; Capture = false; }
    }
    protected override void OnKeyDown(KeyEventArgs e)
    {
        base.OnKeyDown(e);
        if (!Enabled) return;
        if (e.KeyCode == Keys.Left || e.KeyCode == Keys.Down) { Value -= 10; e.Handled = true; }
        else if (e.KeyCode == Keys.Right || e.KeyCode == Keys.Up) { Value += 10; e.Handled = true; }
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.Clear(Parent != null ? Parent.BackColor : StarlightPalette.Surface);
        g.SmoothingMode = SmoothingMode.AntiAlias;

        int pad = 10;
        float trackY = Height / 2f;
        float trackW = Math.Max(10, Width - pad * 2);
        float ratio = maximum > minimum ? (float)(val - minimum) / (maximum - minimum) : 0f;
        float thumbX = pad + trackW * ratio;

        using (var bg = StarlightPalette.RoundedRect(new RectangleF(pad, trackY - 3, trackW, 6), 3))
        using (var bgBrush = new SolidBrush(Color.FromArgb(40, 33, 68)))
            g.FillPath(bgBrush, bg);

        float fillW = Math.Max(6, thumbX - pad);
        using (var fg = StarlightPalette.RoundedRect(new RectangleF(pad, trackY - 3, fillW, 6), 3))
        using (var fgBrush = new LinearGradientBrush(new RectangleF(pad, trackY - 3, Math.Max(10, trackW), 6),
            Enabled ? StarlightPalette.AccentStart : Color.FromArgb(74, 62, 118),
            Enabled ? StarlightPalette.AccentEnd : Color.FromArgb(62, 54, 96), 0f))
            g.FillPath(fgBrush, fg);

        float r = dragging ? 8f : (hovered ? 7.5f : 6.5f);
        if (Enabled && (hovered || dragging))
        {
            using (var glow = new SolidBrush(Color.FromArgb(56, 167, 139, 250)))
                g.FillEllipse(glow, thumbX - r - 3.5f, trackY - r - 3.5f, (r + 3.5f) * 2, (r + 3.5f) * 2);
        }
        using (var tb = new SolidBrush(Enabled ? Color.White : Color.FromArgb(132, 122, 166)))
        using (var tpen = new Pen(Enabled ? StarlightPalette.AccentStart : StarlightPalette.BorderStrong, 2f))
        {
            g.FillEllipse(tb, thumbX - r, trackY - r, r * 2, r * 2);
            g.DrawEllipse(tpen, thumbX - r, trackY - r, r * 2, r * 2);
        }
    }
}

internal sealed class StarBadge : Control
{
    private Color fillColor = StarlightPalette.AccentSoft;
    private Color borderColor = Color.FromArgb(92, 70, 168);
    private Color textColor = StarlightPalette.AccentText;

    public StarBadge()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        BackColor = StarlightPalette.Surface;
        Height = 22;
    }

    public void SetBadge(string text, Color fill, Color border, Color fg, Font font)
    {
        Text = text ?? string.Empty;
        fillColor = fill;
        borderColor = border;
        textColor = fg;
        if (font != null) Font = font;
        Size measured = TextRenderer.MeasureText(Text, Font, new Size(240, Height), TextFormatFlags.NoPrefix);
        Width = Math.Max(48, measured.Width + 16);
        Invalidate();
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        Graphics g = e.Graphics;
        g.Clear(Parent != null ? Parent.BackColor : BackColor);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
        var rect = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
        using (var path = StarlightPalette.RoundedRect(rect, rect.Height / 2f))
        using (var fill = new SolidBrush(fillColor))
        using (var pen = new Pen(borderColor, 1f))
        {
            g.FillPath(fill, path);
            g.DrawPath(pen, path);
        }
        TextRenderer.DrawText(g, Text, Font, ClientRectangle, textColor,
            TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix);
    }
}
