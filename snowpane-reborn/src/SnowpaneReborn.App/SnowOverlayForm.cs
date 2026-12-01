using System.Diagnostics;
using System.Drawing.Drawing2D;

namespace SnowpaneReborn;

internal sealed class SnowOverlayForm : Form
{
    private const int WsExTransparent = 0x00000020;
    private const int WsExLayered = 0x00080000;
    private const int WsExToolWindow = 0x00000080;
    private const int WsExNoActivate = 0x08000000;

    private readonly System.Windows.Forms.Timer _frameTimer;
    private readonly List<Snowflake> _flakes = [];
    private readonly Random _random;
    private readonly Stopwatch _clock = Stopwatch.StartNew();
    private readonly SnowpaneSettings _settings;
    private readonly int _displayIndex;
    private double _lastFrame;
    private float _wind;

    public SnowOverlayForm(Rectangle bounds, int displayIndex, SnowpaneSettings settings)
    {
        _displayIndex = displayIndex;
        _settings = settings;
        _random = new Random(1701 + displayIndex * 7919);

        FormBorderStyle = FormBorderStyle.None;
        ShowInTaskbar = false;
        StartPosition = FormStartPosition.Manual;
        Bounds = bounds;
        TopMost = true;
        BackColor = Color.Magenta;
        TransparencyKey = Color.Magenta;
        DoubleBuffered = true;

        for (var i = 0; i < 150; i++)
            _flakes.Add(CreateFlake(randomizeY: true));

        _frameTimer = new System.Windows.Forms.Timer { Interval = 16 };
        _frameTimer.Tick += (_, _) => AdvanceFrame();
        _frameTimer.Start();
    }

    protected override bool ShowWithoutActivation => true;

    protected override CreateParams CreateParams
    {
        get
        {
            var parameters = base.CreateParams;
            parameters.ExStyle |= WsExLayered | WsExTransparent | WsExToolWindow | WsExNoActivate;
            return parameters;
        }
    }

    protected override void OnPaintBackground(PaintEventArgs e) =>
        e.Graphics.Clear(TransparencyKey);

    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        var graphics = e.Graphics;
        graphics.SmoothingMode = SmoothingMode.AntiAlias;
        graphics.CompositingQuality = CompositingQuality.HighSpeed;

        foreach (var flake in _flakes)
        {
            var alpha = (int)Math.Clamp(flake.Opacity * _settings.Intensity * 255f, 0, 255);
            using var brush = new SolidBrush(Color.FromArgb(alpha, 245, 249, 255));
            var diameter = flake.Size * (0.85f + _settings.Intensity * 0.15f);
            graphics.FillEllipse(brush, flake.X, flake.Y, diameter, diameter);
        }
    }

    private void AdvanceFrame()
    {
        if (_settings.IsPaused)
            return;

        var now = _clock.Elapsed.TotalSeconds;
        var delta = (float)Math.Clamp(now - _lastFrame, 0.001, 0.05);
        _lastFrame = now;

        _wind = MathF.Sin((float)now * 0.17f + _displayIndex) * 13f;

        foreach (var flake in _flakes)
        {
            var intensity = _settings.Intensity;
            flake.X += (_wind * flake.WindFactor + flake.Drift) * delta * intensity;
            flake.Y += flake.FallSpeed * delta * intensity;
            flake.Phase += delta * flake.WobbleSpeed;

            flake.X += MathF.Sin(flake.Phase) * flake.WobbleAmplitude * delta;

            if (flake.Y > ClientSize.Height + flake.Size || flake.X < -30 || flake.X > ClientSize.Width + 30)
            {
                var replacement = CreateFlake(randomizeY: false);
                flake.X = replacement.X;
                flake.Y = -replacement.Size;
                flake.Size = replacement.Size;
                flake.FallSpeed = replacement.FallSpeed;
                flake.WindFactor = replacement.WindFactor;
                flake.Drift = replacement.Drift;
                flake.Opacity = replacement.Opacity;
                flake.WobbleAmplitude = replacement.WobbleAmplitude;
                flake.WobbleSpeed = replacement.WobbleSpeed;
                flake.Phase = replacement.Phase;
            }
        }

        Invalidate();
    }

    private Snowflake CreateFlake(bool randomizeY)
    {
        var depth = (float)_random.NextDouble();
        var size = 1.2f + depth * 4.2f;
        return new Snowflake
        {
            X = (float)_random.NextDouble() * Math.Max(1, ClientSize.Width),
            Y = randomizeY ? (float)_random.NextDouble() * Math.Max(1, ClientSize.Height) : -size,
            Size = size,
            FallSpeed = 24f + depth * 54f,
            WindFactor = 0.35f + depth * 0.9f,
            Drift = ((float)_random.NextDouble() - 0.5f) * 5f,
            Opacity = 0.25f + depth * 0.7f,
            WobbleAmplitude = 2f + depth * 8f,
            WobbleSpeed = 0.8f + (float)_random.NextDouble() * 1.8f,
            Phase = (float)_random.NextDouble() * MathF.Tau
        };
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
            _frameTimer.Dispose();

        base.Dispose(disposing);
    }

    private sealed class Snowflake
    {
        public float X;
        public float Y;
        public float Size;
        public float FallSpeed;
        public float WindFactor;
        public float Drift;
        public float Opacity;
        public float WobbleAmplitude;
        public float WobbleSpeed;
        public float Phase;
    }
}
