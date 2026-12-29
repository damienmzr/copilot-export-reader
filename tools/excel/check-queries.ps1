# Checks the Power Query function against the page: same rows, same sums. Needs Windows, Excel and Node.js.
#   pwsh tools/excel/check-queries.ps1 -Folder <full path of a folder of exports>
param([Parameter(Mandatory)][string]$Folder)
$ids = Get-ChildItem "$PSScriptRoot\..\..\schemas\*.json" | Sort-Object Name | ForEach-Object { $_.BaseName.Substring(3) }
$tmp = Join-Path ([IO.Path]::GetTempPath()) "copilot-exports-$PID"; [void](New-Item -ItemType Directory $tmp)
$ids | Group-Object { [array]::IndexOf($ids, $_) % 2 } | ForEach-Object -Parallel {
  pwsh -NoProfile -File "$using:PSScriptRoot\load.ps1" -Folder $using:Folder -Output "$using:tmp\$($_.Name).json" -Types ($_.Group -join ',')
} -ThrottleLimit 2
$all = [ordered]@{}
Get-ChildItem $tmp | ForEach-Object { (Get-Content -Raw $_ | ConvertFrom-Json -AsHashtable).GetEnumerator() | ForEach-Object { $all[$_.Key] = $_.Value } }
$all | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 "$tmp\all.json"
node "$PSScriptRoot\compare.mjs" queries $Folder "$tmp\all.json"; $code = $LASTEXITCODE
Remove-Item -Recurse -Force $tmp; exit $code
