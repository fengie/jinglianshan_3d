param([Parameter(Mandatory)][string]$Engine)
$ErrorActionPreference = 'Stop'
# Require a recorded decision for these exact binaries. A block is fine for local builds.
$apps = @('Binaries\Win64\UnrealEditor-Cmd.exe','Binaries\Win64\UnrealPak.exe','Binaries\ThirdParty\DotNet\10.0\win-x64\dotnet.exe')
$paths = foreach ($app in $apps) { (Resolve-Path -LiteralPath (Join-Path $Engine $app)).Path }
$rules = Get-NetFirewallRule -PolicyStore ActiveStore -DisplayName ($paths | ForEach-Object {Split-Path $_ -Leaf}) | Where-Object {$_.Direction -eq "Inbound" -and $_.Enabled -eq "True"}
$decisions = foreach ($rule in $rules) {
    if ("$($rule.Profile)" -ne 'Any' -and ("$($rule.Profile)" -notmatch 'Private' -or "$($rule.Profile)" -notmatch 'Public')) {continue}
    $program = ($rule | Get-NetFirewallApplicationFilter).Program
    if ($paths -notcontains $program) {continue}
    $filter = $rule | Get-NetFirewallPortFilter
    if ($filter.LocalPort -ne 'Any' -or $filter.RemotePort -ne 'Any') {continue}
    foreach ($proto in 'TCP','UDP') {
        if ($filter.Protocol -in @('Any',$proto)) {"$program/$proto"}
    }
}
foreach ($path in $paths) {
    foreach ($proto in 'TCP','UDP') {
        if ($decisions -notcontains "$path/$proto") {throw "No existing $proto decision for $(Split-Path $path -Leaf). Stopped before engine launch."}
    }
}
Write-Output 'Existing inbound decisions found for all three tools. Firewall unchanged.'
