# Loads the tables in the Excel data model, adds the eight measures, compares them with the page.
#   pwsh tools/excel/check-measures.ps1 -Folder <full path of a folder of exports>
param([Parameter(Mandatory)][string]$Folder)
. "$PSScriptRoot\lib.ps1"
$measures = Get-Content -Raw "$PSScriptRoot\..\..\powerquery\measures.json" | ConvertFrom-Json; $x = New-Object -ComObject Excel.Application; $result = [ordered]@{}
try {
  [void](Invoke-Excel { if ($x.Ready) { $true } }); $x.DisplayAlerts = $false
  $wb = Invoke-Excel { , $x.Workbooks.Add() }; $queries = Invoke-Excel { , $wb.Queries }; $queries.FastCombine = $true
  $code = [IO.File]::ReadAllText("$PSScriptRoot\..\..\powerquery\CopilotExports.pq"); [void](Invoke-Excel { $queries.Add('CopilotExports', $code) }); $links = Invoke-Excel { , $wb.Connections }
  foreach ($q in ($measures.table | Sort-Object -Unique)) {
    [void](Invoke-Excel { $queries.Add($q, "let Source = CopilotExports(`"$Folder`", `"$($q.Replace('_', '-'))`") in Source") })
    [void](Invoke-Excel { $links.Add2("Query - $q", '', "OLEDB;Provider=Microsoft.Mashup.OleDb.1;Data Source=`$Workbook`$;Location=$q;Extended Properties=", "`"$q`"", 6, $true, $false) })
  }
  $model = Invoke-Excel { , $wb.Model }; [void](Invoke-Excel { $model.Refresh(); $true })
  $tables = Invoke-Excel { , $model.ModelTables }; $list = Invoke-Excel { , $model.ModelMeasures }; $format = Invoke-Excel { , $model.ModelFormatGeneral }
  $ws = Invoke-Excel { , $wb.Worksheets.Item(1) }; $separator = (Get-Culture).TextInfo.ListSeparator; $n = 0
  foreach ($m in $measures) {
    $n++; $dax = $m.dax.Replace(', ', "$separator "); $t = Invoke-Excel { , $tables.Item($m.table) }
    [void](Invoke-Excel { $list.Add($m.name, $t, $dax, $format) })
    $c = Invoke-Excel { , $ws.Cells.Item($n, 1) }; [void](Invoke-Excel { $c.Formula = "=CUBEVALUE(`"ThisWorkbookDataModel`",`"[Measures].[$($m.name)]`")"; $true })
  }
  [void](Invoke-Excel { $x.CalculateUntilAsyncQueriesDone(); $true }); $n = 0
  foreach ($m in $measures) { $n++; $c = Invoke-Excel { , $ws.Cells.Item($n, 1) }; $result[$m.indicator] = Invoke-Excel { $c.Value2 } }
  [void](Invoke-Excel { $wb.Close($false); $true })
} finally { Close-Excel $x }
$file = [IO.Path]::GetTempFileName(); $result | ConvertTo-Json | Set-Content -Encoding utf8 $file
node "$PSScriptRoot\compare.mjs" measures $Folder $file; $code = $LASTEXITCODE; Remove-Item $file; exit $code
