$utf8 = New-Object System.Text.UTF8Encoding $false
$win1254 = [System.Text.Encoding]::GetEncoding(1254)
$win1252 = [System.Text.Encoding]::GetEncoding(1252)

Get-ChildItem "C:\VULQ\src" -Recurse -File -Include *.ts,*.tsx | ForEach-Object {
  $raw = [System.IO.File]::ReadAllText($_.FullName, $utf8)
  if ($raw -match '[\u00C2-\u00C5]') {
    # Her bozuk UTF-8 dizisini tek tek UTF-8'e geri çevir
    $fixed = [regex]::Replace($raw, '([\u00C2-\u00F4][\u0080-\u00BF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u0192\u02C6\u02DC\u2013-\u203A\u20AC\u2122]{1,3})', {
      param($m)
      $s = $m.Value
      try {
        $b1 = $win1254.GetBytes($s)
        $r1 = [System.Text.Encoding]::UTF8.GetString($b1)
        if ($r1 -notmatch '\uFFFD') { return $r1 }
      } catch {}
      try {
        $b2 = $win1252.GetBytes($s)
        $r2 = [System.Text.Encoding]::UTF8.GetString($b2)
        if ($r2 -notmatch '\uFFFD') { return $r2 }
      } catch {}
      return $s
    })
    if ($fixed -ne $raw) {
      [System.IO.File]::WriteAllText($_.FullName, $fixed, $utf8)
      Write-Host "Düzeltildi: $($_.FullName)" -ForegroundColor Green
    }
  }
}
