namespace SnowpaneReborn;

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        ApplicationConfiguration.Initialize();

        var settings = new SnowpaneSettings();
        var overlays = Screen.AllScreens
            .Select((screen, index) => new SnowOverlayForm(screen.Bounds, index, settings))
            .ToArray();

        if (overlays.Length == 0)
            return;

        using var context = new OverlayApplicationContext(overlays, settings);
        foreach (var overlay in overlays)
            overlay.Show();

        Application.Run(context);
    }
}

internal sealed class OverlayApplicationContext : ApplicationContext
{
    private readonly Form[] _overlays;
    private readonly SnowpaneSettings _settings;
    private readonly NotifyIcon _trayIcon;
    private readonly ToolStripMenuItem _pauseItem;
    private readonly ToolStripMenuItem _lowItem;
    private readonly ToolStripMenuItem _normalItem;
    private readonly ToolStripMenuItem _highItem;

    public OverlayApplicationContext(Form[] overlays, SnowpaneSettings settings)
    {
        _overlays = overlays;
        _settings = settings;

        var pauseItem = new ToolStripMenuItem("Pause snowfall");
        pauseItem.Click += (_, _) =>
        {
            _settings.IsPaused = !_settings.IsPaused;
            pauseItem.Checked = _settings.IsPaused;
            pauseItem.Text = _settings.IsPaused ? "Resume snowfall" : "Pause snowfall";
        };
        _pauseItem = pauseItem;

        _lowItem = CreateIntensityItem("Low", 0.5f);
        _normalItem = CreateIntensityItem("Normal", 1.0f);
        _highItem = CreateIntensityItem("High", 1.5f);
        _normalItem.Checked = true;

        var menu = new ContextMenuStrip();
        menu.Items.Add(new ToolStripMenuItem("Snowpane Reborn") { Enabled = false });
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(_pauseItem);

        var intensityMenu = new ToolStripMenuItem("Snow intensity");
        intensityMenu.DropDownItems.AddRange([_lowItem, _normalItem, _highItem]);
        menu.Items.Add(intensityMenu);
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(new ToolStripMenuItem("Exit", null, (_, _) => ExitThread()));

        _trayIcon = new NotifyIcon
        {
            Text = "Snowpane Reborn",
            Icon = SystemIcons.Application,
            ContextMenuStrip = menu,
            Visible = true
        };

        foreach (var overlay in overlays)
            overlay.FormClosed += OnOverlayClosed;
    }

    private ToolStripMenuItem CreateIntensityItem(string label, float value)
    {
        var item = new ToolStripMenuItem(label);
        item.Click += (_, _) =>
        {
            _settings.Intensity = value;
            _lowItem.Checked = value == 0.5f;
            _normalItem.Checked = value == 1.0f;
            _highItem.Checked = value == 1.5f;
        };
        return item;
    }

    private void OnOverlayClosed(object? sender, FormClosedEventArgs e)
    {
        if (_overlays.All(form => form.IsDisposed))
            ExitThread();
    }

    protected override void ExitThreadCore()
    {
        _trayIcon.Visible = false;
        _trayIcon.Dispose();

        foreach (var overlay in _overlays)
        {
            if (!overlay.IsDisposed)
                overlay.Close();
        }

        base.ExitThreadCore();
    }
}
