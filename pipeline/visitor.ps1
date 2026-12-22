param([Parameter(Mandatory)][string]$Engine)
$ErrorActionPreference = 'Stop'
& "$PSScriptRoot/check-local.ps1" $Engine
$project = Join-Path (Split-Path $PSScriptRoot) 'Jinglianshan.uproject'
$editor = Join-Path $Engine 'Binaries\Win64\UnrealEditor-Cmd.exe'
$version = Get-Content (Join-Path $Engine 'Build\Build.version') -Raw | ConvertFrom-Json
if ($version.MajorVersion -ne 5 -or $version.MinorVersion -ne 9) {throw 'Expected Unreal Engine 5.9'}
$cache = (Join-Path $env:LOCALAPPDATA 'Jinglianshan/DDC59').Replace('\','/')
$before = $env:JLS_PHASE
try {
    foreach ($phase in 'import','verify') {
        $env:JLS_PHASE = $phase
        # Both passes inspect the compiled hair sampler. NullRHI cannot
        # enumerate the material's used textures after reloading the assets.
        $render = @('-AllowCommandletRendering','-RenderOffscreen')
        $log = & $editor $project -run=pythonscript "-script=$PSScriptRoot\import_traveller.py" -unattended -nosplash -NoSound @render -NoP4 -NoLiveCoding -stdout -FullStdOutLogOutput -NoCrashDialog "-DDC=(InstalledEnginePak,GalleryCache=Local(Path=$cache,UnusedFileAge=7,DeprecationWarning=false))" -NoZenAutoLaunch -NoTraceServer -NoMessaging 2>&1
        $status = $LASTEXITCODE
        $log | Select-String 'JLS_READY|Error:|Success -|FBXImport: Warning'
        if ($status -ne 0 -or !($log -match 'JLS_READY')) {throw "Visitor $phase failed ($status)"}
    }
} finally {
    $env:JLS_PHASE = $before
}
