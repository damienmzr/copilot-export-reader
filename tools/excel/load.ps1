# Loads the requested queries in a temporary Excel workbook, writes row counts and sums as JSON.
param([Parameter(Mandatory)][string]$Folder, [Parameter(Mandatory)][string]$Output, [Parameter(Mandatory)][string]$Types)
. "$PSScriptRoot\lib.ps1"
$x = New-Object -ComObject Excel.Application
try {
  [void](Invoke-Excel { if ($x.Ready) { $true } }); $x.DisplayAlerts = $false
  $wb = Invoke-Excel { , $x.Workbooks.Add() }; $queries = Invoke-Excel { , $wb.Queries }; $queries.FastCombine = $true
  $code = [IO.File]::ReadAllText("$PSScriptRoot\..\..\powerquery\CopilotExports.pq"); [void](Invoke-Excel { $queries.Add('CopilotExports', $code) })
  $result = [ordered]@{}
  foreach ($id in $Types.Split(',')) {
    try {
      $q = $id.Replace('-', '_'); [void](Invoke-Excel { $queries.Add($q, "let Source = CopilotExports(`"$Folder`", `"$id`") in Source") })
      $ws = Invoke-Excel { , $wb.Worksheets.Add() }; $a1 = Invoke-Excel { , $ws.Range('A1') }
      $table = Invoke-Excel { , $ws.ListObjects.Add(0, "OLEDB;Provider=Microsoft.Mashup.OleDb.1;Data Source=`$Workbook`$;Location=$q;Extended Properties=`"`"", $true, 1, $a1) }
      $qt = Invoke-Excel { , $table.QueryTable }; [void](Invoke-Excel { $qt.CommandType = 2; $qt.CommandText = "SELECT * FROM [$q]"; $true }); [void](Invoke-Excel { $qt.Refresh($false) })
      $rows = Invoke-Excel { $table.ListRows.Count }; $count = Invoke-Excel { $table.ListColumns.Count }; $range = Invoke-Excel { , $table.Range }
      $v = Invoke-Excel { $z = $range.Value2; if ($null -ne $z) { , $z } }
      $columns = @()
      for ($c = 1; $c -le $count; $c++) {
        $sum = 0.0; $filled = 0
        for ($i = 2; $i -le $rows + 1; $i++) { $y = $v[$i, $c]; if ($null -ne $y -and "$y" -ne '') { $filled++; if ($y -is [double]) { $sum += $y } } }
        $columns += [ordered]@{ id = [string]$v[1, $c]; filled = $filled; sum = [math]::Round($sum, 2) }
      }
      $result[$id] = [ordered]@{ rows = $rows; columns = $columns }
    } catch { $result[$id] = [ordered]@{ error = $_.Exception.Message } }
  }
  $result | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 $Output; [void](Invoke-Excel { $wb.Close($false); $true })
} finally { Close-Excel $x }
