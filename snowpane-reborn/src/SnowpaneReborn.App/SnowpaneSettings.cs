namespace SnowpaneReborn;

internal sealed class SnowpaneSettings
{
    public bool IsPaused { get; set; }
    public float Intensity { get; set; } = 1.0f;

    public string IntensityLabel => Intensity switch
    {
        < 0.75f => "Low",
        < 1.25f => "Normal",
        _ => "High"
    };
}
