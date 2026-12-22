using UnrealBuildTool;
public class JinglianshanEditorTarget : TargetRules
{
    public JinglianshanEditorTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("Jinglianshan");
    }
}
