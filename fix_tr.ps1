$utf8 = New-Object System.Text.UTF8Encoding $false
$pairs = @(
  @([char]0x00C3+[char]0x2021, "Ç"), @([char]0x00C3+[char]0x00A7, "ç"),
  @([char]0x00C4+[char]0x017E, "Ğ"), @([char]0x00C4+[char]0x0178, "ğ"),
  @([char]0x00C4+[char]0x00B0, "İ"), @([char]0x00C4+[char]0x00B1, "ı"),
  @([char]0x00C3+[char]0x2013, "Ö"), @([char]0x00C3+[char]0x00B6, "ö"),
  @([char]0x00C5+[char]0x017E, "Ş"), @([char]0x00C5+[char]0x0178, "ş"),
  @([char]0x00C3+[char]0x0153, "Ü"), @([char]0x00C3+[char]0x00BC, "ü"),
  @([char]0x00C3+[char]0x0087, "Ç"), @([char]0x00C4+[char]0x009E, "Ğ"),
  @([char]0x00C4+[char]0x009F, "ğ"), @([char]0x00C3+[char]0x0096, "Ö"),
  @([char]0x00C5+[char]0x009E, "Ş"), @([char]0x00C5+[char]0x009F, "ş"),
  @([char]0x00C3+[char]0x009C, "Ü"), @([char]0x00C2+[char]0x00B7, "·"),
  @([char]0x00E2+[char]0x20AC+[char]0x201C, "–"),
  @([char]0x00E2+[char]0x20AC+[char]0x201D, "—"),
  @([char]0x00E2+[char]0x20AC+[char]0x00A2, "•")
)
Get-ChildItem "C:\VULQ\src" -Recurse -Include *.ts,*.tsx | ForEach-Object {
  $t = [System.IO.File]::ReadAllText($_.FullName, $utf8)
  $o = $t
  foreach ($p in $pairs) { $t = $t.Replace($p[0], $p[1]) }
  if ($t -ne $o) {
    [System.IO.File]::WriteAllText($_.FullName, $t, $utf8)
    Write-Host "Temizlendi: $($_.Name)" -ForegroundColor Green
  }
}
