using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Antigravity Starlight Setup")]
[assembly: AssemblyProduct("Antigravity Starlight")]
[assembly: AssemblyVersion("0.2.0.0")]

internal sealed partial class Setup : Form
{
    private const string RegistryPath = @"Software\AntigravityStarlight";
    private const string RegistryLanguageValue = "InstallerLanguage";

    private readonly StarTextBox app = new StarTextBox();
    private readonly StarButton browse = new StarButton();
    private readonly StarButton wallpaperEditor = new StarButton();
    private readonly StarButton install = new StarButton();
    private readonly StarButton uninstall = new StarButton();
    private readonly StarButton minimizeBtn = new StarButton();
    private readonly StarButton closeBtn = new StarButton();
    private readonly SegmentedToggle language = new SegmentedToggle();
    private readonly StarProgressBar progress = new StarProgressBar();
    private readonly Label status = new Label();
    private StarToggleRow skin;
    private StarToggleRow motion;
    private StarToggleRow pet;
    private StarToggleRow effort;
    private StarToggleRow zh;
    private bool busy;
    private bool chinese;
    private bool loadingSettings;
    private Dictionary<string, WallpaperChoice> wallpapers;
    private Dictionary<string, WallpaperChoice> installedWallpapers = new Dictionary<string, WallpaperChoice>();

    private static string InstallDirectory
    {
        get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "AntigravityStarlight"); }
    }

    [STAThread]
    private static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Setup());
    }

    private Setup()
    {
        BuildLayout();
        SetStatus("Antigravity will restart to apply your choices.", "安装完成后将自动重启 Antigravity 以应用设置。");
        LoadSettings();
        ApplyLanguage();
        UpdateActions();
    }

    private static string FindApplication()
    {
        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        foreach (string path in new[] {
            Environment.GetEnvironmentVariable("AGY_STARLIGHT_APP"),
            Path.Combine(local, "Programs", "Antigravity", "Antigravity.exe"),
            Path.Combine(local, "Antigravity", "Antigravity.exe"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Antigravity", "Antigravity.exe"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Antigravity", "Antigravity.exe")
        })
            if (IsAntigravity(path)) return path;
        return string.Empty;
    }

    private static bool IsAntigravity(string path)
    {
        return !string.IsNullOrWhiteSpace(path) && File.Exists(path) &&
            string.Equals(Path.GetFileName(path), "Antigravity.exe", StringComparison.OrdinalIgnoreCase);
    }

    private static string ReadStoredLanguage()
    {
        try
        {
            using (RegistryKey key = Registry.CurrentUser.OpenSubKey(RegistryPath))
            {
                if (key != null)
                {
                    var val = key.GetValue(RegistryLanguageValue) as string;
                    if (!string.IsNullOrEmpty(val)) return val;
                }
            }
        }
        catch { }
        return null;
    }

    private static void SaveStoredLanguage(bool isChinese)
    {
        try
        {
            using (RegistryKey key = Registry.CurrentUser.CreateSubKey(RegistryPath))
            {
                if (key != null) key.SetValue(RegistryLanguageValue, isChinese ? "zh-CN" : "en");
            }
        }
        catch { }
    }

    private void LoadSettings()
    {
        loadingSettings = true;
        try
        {
            app.Text = FindApplication();
            installedWallpapers = WallpaperEditor.ReadInstalled(InstallDirectory);
            string preferredLang = ReadStoredLanguage();

            string file = Path.Combine(InstallDirectory, "settings.json");
            if (File.Exists(file))
            {
                try
                {
                    var values = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(file, Encoding.UTF8));
                    object value;
                    if (values != null)
                    {
                        if (values.TryGetValue("AppPath", out value) && IsAntigravity(value as string)) app.Text = (string)value;
                        if (values.TryGetValue("Skin", out value) && value is bool) skin.Checked = (bool)value;
                        if (values.TryGetValue("Motion", out value) && value is bool) motion.Checked = (bool)value;
                        if (values.TryGetValue("Pet", out value) && value is bool) pet.Checked = (bool)value;
                        if (values.TryGetValue("Effort", out value) && value is bool) effort.Checked = (bool)value;
                        if (values.TryGetValue("WithZh", out value) && value is bool) zh.Checked = (bool)value;
                        if (string.IsNullOrEmpty(preferredLang) && values.TryGetValue("InstallerLanguage", out value))
                            preferredLang = value as string;
                    }
                }
                catch (Exception ex)
                {
                    SetStatus("Could not load saved choices. Setup will use the displayed choices.", "无法加载已保存的配置，将使用当前显示的选项。");
                    Debug.WriteLine(ex.Message);
                }
            }

            language.SelectedIndex = string.Equals(preferredLang, "zh-CN", StringComparison.OrdinalIgnoreCase) ? 1 : 0;
        }
        finally
        {
            loadingSettings = false;
        }
    }

    private void BrowseForApplication()
    {
        using (var dialog = new OpenFileDialog {
            Title = T("Select Antigravity.exe", "选择 Antigravity.exe"),
            Filter = T("Antigravity executable", "Antigravity 主程序") + " (Antigravity.exe)|Antigravity.exe",
            CheckFileExists = true
        })
        {
            if (IsAntigravity(app.Text)) dialog.InitialDirectory = Path.GetDirectoryName(app.Text);
            if (dialog.ShowDialog(this) == DialogResult.OK) app.Text = dialog.FileName;
        }
    }

    private Dictionary<string, WallpaperChoice> ActiveWallpapers()
    {
        return wallpapers ?? installedWallpapers ?? new Dictionary<string, WallpaperChoice>();
    }

    private void UpdateActions()
    {
        int enabledCount = (skin.Checked ? 1 : 0) + (motion.Checked ? 1 : 0) + (pet.Checked ? 1 : 0) +
            (effort.Checked ? 1 : 0) + (zh.Checked ? 1 : 0);
        install.Enabled = !busy && enabledCount > 0;
        uninstall.Enabled = !busy && Directory.Exists(InstallDirectory);
        wallpaperEditor.Enabled = !busy && skin.Checked;
        UpdateDynamicIndicators(enabledCount, IsAntigravity(app.Text.Trim().Trim('"')));
    }

    private void EditWallpapers()
    {
        try
        {
            using (var editor = new WallpaperEditor(ActiveWallpapers(), chinese))
            {
                if (editor.ShowDialog(this) == DialogResult.OK)
                {
                    wallpapers = editor.Choices;
                    UpdateActions();
                }
            }
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, ex.Message, T("Wallpaper Studio", "壁纸槽位编辑器"), MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private async Task RunSetup(bool remove)
    {
        string application = app.Text.Trim().Trim('"');
        if (!remove && !IsAntigravity(application))
        {
            SetStatus("Browse to an installed Antigravity.exe and try again.", "请先选择已安装的 Antigravity.exe，然后重试。");
            app.Inner.Focus();
            return;
        }

        var args = new List<string> { "-Restart" };
        if (IsAntigravity(application)) args.AddRange(new[] { "-AppPath", Quote(application) });
        if (!remove)
        {
            args.AddRange(new[] { "-InstallerLanguage", chinese ? "zh-CN" : "en" });
            if (zh.Checked) args.Add("-WithZh");
            if (!skin.Checked) args.Add("-NoSkin");
            if (!motion.Checked) args.Add("-NoMotion");
            if (!pet.Checked) args.Add("-NoPet");
            if (!effort.Checked) args.Add("-NoEffort");
        }
        busy = true;
        UpdateActions();
        app.Enabled = browse.Enabled = skin.Enabled = motion.Enabled = pet.Enabled = effort.Enabled = zh.Enabled = false;
        language.Enabled = closeBtn.Enabled = false;
        progress.Visible = true;
        if (remove) SetStatus("Preparing to uninstall…", "正在准备卸载…");
        else SetStatus("Preparing the installation…", "正在准备安装…");
        try
        {
            var choices = remove ? null : wallpapers;
            await Task.Run(() => RunWorker(remove ? "uninstall.ps1" : "install.ps1", args, choices));
            if (remove)
            {
                SetStatus("Starlight was uninstalled.", "星穹套件已卸载。");
                wallpapers = null;
                installedWallpapers = new Dictionary<string, WallpaperChoice>();
            }
            else
            {
                SetStatus("Starlight is installed and Antigravity restarted.", "星穹套件已安装，Antigravity 已重启。");
                wallpapers = null;
                installedWallpapers = WallpaperEditor.ReadInstalled(InstallDirectory);
            }
        }
        catch (Exception ex)
        {
            if (remove) SetStatus("Uninstall could not finish.", "卸载未完成。");
            else SetStatus("Setup could not finish.", "安装未完成。");
            MessageBox.Show(this, ex.Message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally
        {
            progress.Visible = false;
            busy = false;
            app.Enabled = browse.Enabled = skin.Enabled = motion.Enabled = pet.Enabled = effort.Enabled = zh.Enabled = true;
            language.Enabled = closeBtn.Enabled = true;
            UpdateActions();
        }
    }

    private void ShowWorkerProgress(string line)
    {
        switch (line)
        {
            case "Building your selected Starlight features...":
                SetStatus("Building selected components…", "正在构建所选组件…");
                break;
            case "Closing Antigravity so it can restart with the selected features...":
                SetStatus("Closing Antigravity…", "正在关闭 Antigravity…");
                break;
            case "Saving the installation and desktop shortcut...":
                SetStatus("Saving files and creating the desktop shortcut…", "正在保存文件并创建桌面快捷方式…");
                break;
            case "Starting Antigravity and checking that Starlight loads...":
                SetStatus("Starting Antigravity and checking Starlight…", "正在启动 Antigravity 并确认星穹套件已加载…");
                break;
            case "Removing Starlight files and the desktop shortcut...":
                SetStatus("Removing Starlight files and shortcut…", "正在移除星穹套件文件与快捷方式…");
                break;
        }
    }

    private void RunWorker(string script, List<string> args, Dictionary<string, WallpaperChoice> choices)
    {
        string folder = Path.Combine(Path.GetTempPath(), "starlight-setup-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(folder);
        try
        {
            string payload = Path.Combine(folder, "payload.zip");
            using (Stream source = typeof(Setup).Assembly.GetManifestResourceStream("starlight.payload.zip"))
            using (FileStream output = File.Create(payload))
                source.CopyTo(output);
            ZipFile.ExtractToDirectory(payload, folder);
            if (choices != null)
            {
                string config = Path.Combine(folder, "wallpapers.json");
                File.WriteAllText(config, new JavaScriptSerializer().Serialize(choices), new UTF8Encoding(false));
                args.AddRange(new[] { "-WallpaperConfig", Quote(config) });
            }

            string ps = Path.Combine(Environment.SystemDirectory, @"WindowsPowerShell\v1.0\powershell.exe");
            var start = new ProcessStartInfo(ps,
                "-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File " +
                Quote(Path.Combine(folder, "windows", script)) + " " + string.Join(" ", args))
            {
                WorkingDirectory = folder, UseShellExecute = false, CreateNoWindow = true,
                RedirectStandardOutput = true, RedirectStandardError = true
            };
            var diagnostics = new StringBuilder();
            using (var worker = new Process { StartInfo = start })
            {
                worker.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e)
                {
                    if (string.IsNullOrWhiteSpace(e.Data)) return;
                    diagnostics.AppendLine(e.Data);
                    if (!e.Data.StartsWith("[starlight]", StringComparison.Ordinal))
                        BeginInvoke((Action)(() => { if (busy) ShowWorkerProgress(e.Data); }));
                };
                worker.Start();
                worker.BeginOutputReadLine();
                Task<string> errors = worker.StandardError.ReadToEndAsync();
                worker.WaitForExit();
                if (worker.ExitCode != 0)
                    throw new InvalidOperationException((diagnostics.ToString() + errors.Result).Trim());
            }
        }
        finally
        {
            Directory.Delete(folder, true);
        }
    }

    private static string Quote(string path)
    {
        return "\"" + path + "\"";
    }
}
