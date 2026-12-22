using UnrealBuildTool;
public class JinglianshanTarget : TargetRules
{
    public JinglianshanTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("Jinglianshan");
    }
}
