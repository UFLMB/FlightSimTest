namespace SnowpaneReborn;

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        ApplicationConfiguration.Initialize();

        var overlays = Screen.AllScreens
            .Select((screen, index) => new SnowOverlayForm(screen.Bounds, index))
            .ToArray();

        if (overlays.Length == 0)
            return;

        foreach (var overlay in overlays)
            overlay.Show();

        Application.Run(new OverlayApplicationContext(overlays));
    }
}

internal sealed class OverlayApplicationContext : ApplicationContext
{
    private readonly Form[] _overlays;

    public OverlayApplicationContext(Form[] overlays)
    {
        _overlays = overlays;
        MainForm = overlays[0];
        foreach (var overlay in overlays)
            overlay.FormClosed += OnOverlayClosed;
    }

    private void OnOverlayClosed(object? sender, FormClosedEventArgs e)
    {
        if (_overlays.All(form => form.IsDisposed))
            ExitThread();
    }

    protected override void ExitThreadCore()
    {
        foreach (var overlay in _overlays)
        {
            if (!overlay.IsDisposed)
                overlay.Close();
        }

        base.ExitThreadCore();
    }
}
