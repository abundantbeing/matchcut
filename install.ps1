param(
  [string[]]$Targets = @(),
  [string[]]$Only = @(),
  [string]$Dest = '',
  [switch]$List,
  [switch]$Uninstall,
  [switch]$Help
)
$ErrorActionPreference = 'Stop'
if ($Help) {
  @'
Link the matchcut skills into your agents' skill folders (Windows). Links, not copies:
a `git pull` here updates every installed skill in place. Junctions need no admin rights.

  ./install.ps1                         the shared ~\.agents\skills, plus Claude Code, Hermes and
                                        Cline when they are on this computer
  ./install.ps1 -Targets hermes,claude  only these: agents, claude, hermes, codex, grok, gemini,
                                        copilot, opencode, cline, factory, kiro
  ./install.ps1 -Only matchcut,ui-reel
  ./install.ps1 -List
  ./install.ps1 -Uninstall
  ./install.ps1 -Dest D:\tmp\skills     any folder (for testing)
'@
  exit 0
}
$Targets = @($Targets | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
$Only = @($Only | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
$repo = Split-Path -Parent $MyInvocation.MyCommand.Path
$skillsDir = Join-Path $repo 'skills'
$homeDir = $env:USERPROFILE
$hermesHome = if ($env:HERMES_HOME) { $env:HERMES_HOME } elseif ($env:LOCALAPPDATA -and (Test-Path (Join-Path $env:LOCALAPPDATA 'hermes'))) { Join-Path $env:LOCALAPPDATA 'hermes' } else { Join-Path $homeDir '.hermes' }
$claudeHome = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $homeDir '.claude' }
$geminiHome = if ($env:GEMINI_CLI_HOME) { $env:GEMINI_CLI_HOME } else { $homeDir }
$copilotHome = if ($env:COPILOT_HOME) { $env:COPILOT_HOME } else { Join-Path $homeDir '.copilot' }
$known = [ordered]@{
  agents   = Join-Path $homeDir '.agents\skills'
  codex    = Join-Path $homeDir '.agents\skills'
  claude   = Join-Path $claudeHome 'skills'
  hermes   = Join-Path $hermesHome 'skills\media'
  grok     = Join-Path $homeDir '.grok\skills'
  gemini   = Join-Path $geminiHome '.gemini\skills'
  copilot  = Join-Path $copilotHome 'skills'
  opencode = Join-Path $homeDir '.config\opencode\skills'
  cline    = Join-Path $homeDir '.cline\skills'
  factory  = Join-Path $homeDir '.factory\skills'
  kiro     = Join-Path $homeDir '.kiro\skills'
}
$present = @{ agents = $true; claude = (Test-Path $claudeHome); hermes = (Test-Path $hermesHome); cline = (Test-Path (Join-Path $homeDir '.cline')) }
$folders = if ($Dest) { @($Dest) } elseif ($Targets.Count) {
  $Targets | ForEach-Object {
    if (-not $known.Contains($_)) { throw "Unknown target '$_'. Use: $($known.Keys -join ', ')" }
    $known[$_]
  } | Select-Object -Unique
} else {
  @('agents', 'claude', 'hermes', 'cline') | Where-Object { $present[$_] } | ForEach-Object { $known[$_] }
}
if ($Uninstall -and -not $Dest) { $folders = @($folders) + @((Join-Path $homeDir '.codex\skills'), (Join-Path $hermesHome 'skills')) }

$skills = Get-ChildItem $skillsDir -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'SKILL.md') }
if ($Only.Count) { $skills = $skills | Where-Object { $Only -contains $_.Name } }

if ($List) {
  foreach ($s in $skills) {
    $desc = (Select-String -Path (Join-Path $s.FullName 'SKILL.md') -Pattern '^description:' | Select-Object -First 1).Line -replace '^description:\s*', ''
    '{0,-18} {1}' -f $s.Name, ($desc.Substring(0, [Math]::Min(90, $desc.Length)))
  }
  return
}

function Get-LinkTarget($path) {
  $item = Get-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue
  if ($item -and $item.LinkType) { return [string]($item.Target | Select-Object -First 1) }
  return $null
}

foreach ($folder in $folders) {
  if ($Uninstall -and -not (Test-Path $folder)) { continue }
  if (-not (Test-Path $folder)) { New-Item -ItemType Directory -Path $folder -Force | Out-Null }
  foreach ($s in $skills) {
    $link = Join-Path $folder $s.Name
    $target = Get-LinkTarget $link
    if ($Uninstall) {
      if ($target -and ($target -like "$skillsDir*")) {
        (Get-Item -LiteralPath $link -Force).Delete()
        Write-Host "removed  $link"
      }
      continue
    }
    if ($target) {
      if ($target -like "$skillsDir*") { (Get-Item -LiteralPath $link -Force).Delete() }
      else { Write-Host "skip     $link (links somewhere else; remove it first)"; continue }
    } elseif (Test-Path -LiteralPath $link) {
      Write-Host "skip     $link (a real folder is there; move it aside first)"; continue
    }
    New-Item -ItemType Junction -Path $link -Target $s.FullName | Out-Null
    Write-Host "linked   $link"
  }
}
if (-not $Uninstall) {
  Write-Host "`nDone. Start a new agent session to load the skills."
  Write-Host "Codex, Grok Build, Gemini CLI, Copilot, OpenCode, Amp, goose, Kiro and Factory read ~\.agents\skills."
  Write-Host "An agent with no skills folder: point it at AGENTS.md in this repo."
}
