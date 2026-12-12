# src/ дан index.html йиғади: shell.html + app.css + SheetJS мини + app.js
$root = $PSScriptRoot
$enc = [Text.UTF8Encoding]::new($false)
$shell = [IO.File]::ReadAllText("$root\src\shell.html", $enc)
$css = [IO.File]::ReadAllText("$root\src\app.css", $enc)
$js = [IO.File]::ReadAllText("$root\src\app.js", $enc)
$xlsx = [IO.File]::ReadAllText("$root\src\xlsx.mini.min.js", $enc)
$out = $shell.Replace('/*CSS*/', $css).Replace('/*SHEETJS*/', $xlsx.Replace('</script', '<\/script')).Replace('/*JS*/', $js)
[IO.File]::WriteAllText("$root\index.html", $out, $enc)
"index.html: $([math]::Round($out.Length/1KB)) КБ"
