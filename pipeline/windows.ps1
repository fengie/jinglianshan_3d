param([Parameter(Mandatory)][string]$Engine, [string]$Archive, [switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$Engine = (Resolve-Path -LiteralPath $Engine).Path
& "$PSScriptRoot/check-local.ps1" $Engine
$root = Split-Path $PSScriptRoot
$project = Join-Path $root 'Jinglianshan.uproject'
$cache = (Join-Path $env:LOCALAPPDATA 'Jinglianshan/DDC59').Replace('\','/')
if ($Archive -and (Test-Path -LiteralPath $Archive)) {throw 'Choose a new archive path'}
if ($CheckOnly) {return}
& "$Engine\Build\BatchFiles\Build.bat" JinglianshanEditor Win64 Development "-Project=$project" -NoHotReloadFromIDE -WaitMutex -MaxParallelActions=6 -Compiler=VisualStudio2026 -NoUBA "-UBAHost=127.0.0.1"
if ($LASTEXITCODE) {throw 'Editor build failed'}
& "$PSScriptRoot/visitor.ps1" $Engine
& "$Engine\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$project" -noP4 -platform=Win64 -clientconfig=Shipping -build -cook -map=/Engine/Maps/Entry -stage -pak -iostore -package -compressed -nodebuginfo -unattended -utf8output -noeditorbuild -nocompileeditor "-ubtargs=-MaxParallelActions=6 -NoUBA -UBAHost=127.0.0.1" "-AdditionalCookerOptions=-DDC=(InstalledEnginePak,GalleryCache=Local(Path=$cache,UnusedFileAge=7,DeprecationWarning=false)) -NoZenAutoLaunch -SkipZenStore -NoTraceServer -NoMessaging" "-AdditionalPakOptions=-NoTraceServer -NoMessaging" "-AdditionalIoStoreOptions=-NoTraceServer -NoMessaging"
if ($LASTEXITCODE) {throw 'Shipping build failed'}
if ($Archive) {
    & python -B "$PSScriptRoot/archive.py" $Archive
    if ($LASTEXITCODE) {throw 'Archive verification failed'}
}
