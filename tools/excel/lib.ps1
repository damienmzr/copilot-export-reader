# Excel refuses calls while it is busy: try again for 20 seconds at most.
function Invoke-Excel([scriptblock]$Block) {
  $limit = (Get-Date).AddSeconds(20)
  while ($true) {
    try { $answer = & $Block; if ($null -eq $answer) { throw 'Empty answer' }; return , $answer }
    catch {
      # 0x80010001 and 0x8001010A: Excel is busy. The other messages appear while an object is not ready yet (English and French).
      if ((Get-Date) -gt $limit -or $_.Exception.Message -notmatch '0x80010001|0x8001010A|Empty answer|cannot be found|introuvable|null') { throw }
      Start-Sleep -Milliseconds 300
    }
  }
}
function Close-Excel($Excel) {
  try { [void](Invoke-Excel { $Excel.Quit(); $true }) } catch {}
  [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($Excel)
}
