# Lit a voix haute les textes deposes par le jeu : un fichier .txt entre, un fichier .wav sort.
# Texte de ce script sans accents : Windows PowerShell lit mal les accents d'un script sans marque d'encodage.
param([string]$Dossier, [int]$Parent)
$ErrorActionPreference = 'Stop'

function Preparer-VoixWindows {
  Add-Type -AssemblyName System.Speech
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $voix = @($s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like 'fr*' } | Sort-Object { if ($_.VoiceInfo.Culture.Name -eq 'fr-FR') { 0 } else { 1 } })
  if ($voix.Count -eq 0) { throw 'aucune voix francaise (voix classiques)' }
  $s.SelectVoice($voix[0].VoiceInfo.Name)
  $s.Rate = 1
  $script:synthese = $s
  $script:moteur = 'classique'
  return $voix[0].VoiceInfo.Name
}

# Certains PC n'ont le francais que dans les voix recentes de Windows.
function Preparer-VoixRecente {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $type = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
  $voix = @($type::AllVoices | Where-Object { $_.Language -like 'fr*' } | Sort-Object { if ($_.Language -eq 'fr-FR') { 0 } else { 1 } })
  if ($voix.Count -eq 0) { throw 'aucune voix francaise (voix recentes)' }
  $s = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
  $s.Voice = $voix[0]
  $script:synthese = $s
  $flux = [Windows.Media.SpeechSynthesis.SpeechSynthesisStream, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
  $script:enTache = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0].MakeGenericMethod($flux)
  $script:moteur = 'recent'
  return $voix[0].DisplayName
}

function Dire([string]$Texte, [string]$Fichier) {
  if ($script:moteur -eq 'classique') {
    $script:synthese.SetOutputToWaveFile($Fichier)
    try { $script:synthese.Speak($Texte) } finally { $script:synthese.SetOutputToNull() }
    return
  }
  $tache = $script:enTache.Invoke($null, @($script:synthese.SynthesizeTextToStreamAsync($Texte)))
  $entree = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($tache.Result)
  $sortie = [System.IO.File]::Create($Fichier)
  try { $entree.CopyTo($sortie) } finally { $sortie.Dispose(); $entree.Dispose() }
}

$utf8 = New-Object System.Text.UTF8Encoding $false
try {
  try { $nom = Preparer-VoixWindows } catch { $premier = $_.Exception.Message; try { $nom = Preparer-VoixRecente } catch { throw "$premier ; $($_.Exception.Message)" } }
  [System.IO.File]::WriteAllText((Join-Path $Dossier 'pret'), [string]$nom, $utf8)
} catch {
  [System.IO.File]::WriteAllText((Join-Path $Dossier 'echec'), $_.Exception.Message, $utf8)
  exit 1
}

$tours = 0
while ($true) {
  foreach ($f in ([System.IO.Directory]::GetFiles($Dossier, '*.txt') | Sort-Object)) {
    $base = $f.Substring(0, $f.Length - 4)
    try {
      Dire ([System.IO.File]::ReadAllText($f, $utf8)) "$base.tmp"
      [System.IO.File]::Move("$base.tmp", "$base.wav")
    } catch { [System.IO.File]::WriteAllText("$base.non", $_.Exception.Message, $utf8) }
    [System.IO.File]::Delete($f)
  }
  Start-Sleep -Milliseconds 25
  $tours++
  # Le jeu est ferme : on s'arrete aussi.
  if ($tours % 80 -eq 0 -and -not (Get-Process -Id $Parent -ErrorAction SilentlyContinue)) { exit 0 }
}
