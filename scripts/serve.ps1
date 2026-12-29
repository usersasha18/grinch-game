# Minimal static file server for local development on Windows (no Python/Node needed).
# Usage: powershell -ExecutionPolicy Bypass -File scripts\serve.ps1 [-Port 8000]
param(
  [int]$Port = 8000
)

$Root = Split-Path -Parent $PSScriptRoot

$mimeTypes = @{
  '.html'  = 'text/html; charset=utf-8'
  '.css'   = 'text/css; charset=utf-8'
  '.js'    = 'text/javascript; charset=utf-8'
  '.mjs'   = 'text/javascript; charset=utf-8'
  '.json'  = 'application/json; charset=utf-8'
  '.svg'   = 'image/svg+xml'
  '.png'   = 'image/png'
  '.jpg'   = 'image/jpeg'
  '.jpeg'  = 'image/jpeg'
  '.gif'   = 'image/gif'
  '.webp'  = 'image/webp'
  '.ico'   = 'image/x-icon'
  '.mp3'   = 'audio/mpeg'
  '.ogg'   = 'audio/ogg'
  '.wav'   = 'audio/wav'
  '.woff2' = 'font/woff2'
  '.txt'   = 'text/plain; charset=utf-8'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Algogol dev server: http://localhost:$Port/ (Ctrl+C to stop)"

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    try {
      $relative = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart('/')
      if ([string]::IsNullOrEmpty($relative)) { $relative = 'index.html' }

      $fullPath = [IO.Path]::GetFullPath((Join-Path $Root $relative))
      $rootFull = [IO.Path]::GetFullPath($Root).TrimEnd('\') + '\'

      if (-not $fullPath.StartsWith($rootFull, [StringComparison]::OrdinalIgnoreCase) -or
          -not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
        $context.Response.StatusCode = 404
        $context.Response.Close()
        continue
      }

      $bytes = [IO.File]::ReadAllBytes($fullPath)
      $extension = [IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $contentType = if ($mimeTypes.ContainsKey($extension)) { $mimeTypes[$extension] } else { 'application/octet-stream' }

      $context.Response.ContentType = $contentType
      $context.Response.ContentLength64 = $bytes.Length
      $context.Response.Headers.Add('Cache-Control', 'no-store')
      $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      $context.Response.Close()
    } catch {
      try { $context.Response.StatusCode = 500; $context.Response.Close() } catch { }
    }
  }
} finally {
  $listener.Stop()
}
