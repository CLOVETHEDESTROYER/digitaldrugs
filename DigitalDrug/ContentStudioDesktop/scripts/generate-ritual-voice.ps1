# Optional authoring tool. Playback uses the bundled WAVs on both Windows and macOS.
# Regenerate after editing RITUAL_GUIDES in src/live/chakraJourney.ts.
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    if (Test-Path -LiteralPath 'resources/Ritual/narration.json') { throw 'Custom ElevenLabs narration is installed. Generate replacement speech in a separate folder to preserve it.' }
    $items = node --input-type=module -e "import {RITUAL_GUIDES} from './src/live/chakraJourney.ts'; process.stdout.write(JSON.stringify(RITUAL_GUIDES));" | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0) { throw 'Could not read the ritual script.' }
    New-Item -ItemType Directory -Force resources/Ritual | Out-Null
    $voice = New-Object -ComObject SAPI.SpVoice
    $voice.Rate = -2
    foreach ($item in $items) {
        $stream = New-Object -ComObject SAPI.SpFileStream
        try {
            $stream.Format.Type = 22
            $stream.Open((Join-Path (Get-Location) ('resources/Ritual/' + $item.id + '.wav')), 3)
            $voice.AudioOutputStream = $stream
            $voice.Speak($item.text) | Out-Null
        } finally { $stream.Close() }
    }
    Write-Output ('Recorded with ' + $voice.Voice.GetDescription())
} finally { Pop-Location }
