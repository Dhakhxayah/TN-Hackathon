# CASE TRACE demonstration

Play **final_demo.mp4**. The film runs 1 minute 58 seconds at 1920 × 1080, 30 fps. English narration, instrumental music, effects and open captions are part of the movie. The separate subtitles.srt contains the same text.

## What the film demonstrates

The opening quotes two fictional messages from the saved CSV. The walkthrough uses the actual Vite application with its Node.js server, a fresh temporary case, and two same-origin browser views. The browser recording includes the visible pointer and click rings. The report is the PDF downloaded during the recording.

The internal test channel uses an offline Naive Bayes classifier to select approved questions. External connectors are simulations. A shared payment ID supports a relationship between the records. The owners of the accounts require independent verification. The integrity test changes a copy, and the server verifies the saved chain against its local baseline.

The recorded case has six messages, one accepted payment ID and one approved association. The PDF and CSV hashes matched the export history. A separate local browser test verified administrator restrictions, manual takeover, suggested replies, duplicate request handling and persistence after restart. The optional Ollama integration was outside the recorded workflow.

## Edit or render the existing project

Use a Mac with Node.js 24, FFmpeg, FFprobe and Chrome. Run these commands from this folder. The included footage, score, narration, timings, report and GSAP runtime are sufficient for rendering.

```sh
npx --yes hyperframes@0.10.70 preview
npx --yes hyperframes@0.10.70 check --json
npx --yes hyperframes@0.10.70 render --quality delivery --workers 3 --fps 30 -o final_demo.mp4
python3 scripts/verify.py
```

The verification script uses Python 3.10 or later with NumPy and Pillow. It checks the streams, decodes the full film, measures loudness, checks the caption area at every cue midpoint and exports two contact sheets.

## Regenerate the assets

Work on a copy if you want to keep the recorded case. A new run produces new identifiers, timestamps and file hashes. The application dependencies must already be installed in the repository root. The recording script launches Vite on port 5188 with an isolated temporary case directory. It uses Google Chrome and the Playwright FFmpeg binary for browser video.

```sh
npm install --prefix /private/tmp/ct-film-browser playwright-core@1.66.1
export NODE_PATH=/private/tmp/ct-film-browser/node_modules
export PLAYWRIGHT_BROWSERS_PATH=/private/tmp/ct-film-browser/browsers
node /private/tmp/ct-film-browser/node_modules/playwright-core/cli.js install ffmpeg
node scripts/record_demo.cjs
ffmpeg -y -i recordings/raw.webm -c:v libx264 -preset veryfast -crf 15 -pix_fmt yuv420p -movflags +faststart recordings/raw_application_recording.mp4
swift -module-cache-path /private/tmp/ct-swift scripts/report.swift
```

The last command uses macOS PDFKit to extract the page containing the approved association. The action log in recordings/times.json anchors cuts to the captured interactions. Review the camera moves after a new take.

### Narration and soundtrack

The final narration uses the local Kokoro v1.0 British English voice bm_george. The script records each caption phrase separately and measures its trimmed audio. When editing narration.txt, keep one paragraph per scene and update the word breaks in generate_voiceover.py. The music and effects are original procedural audio generated locally in edit_video.py. The mix uses compression on speech, a quieter score and a peak limiter.

```sh
python3 -m venv /private/tmp/ct-film-python
source /private/tmp/ct-film-python/bin/activate
python -m pip install kokoro-onnx==0.4.9 pillow
export KOKORO_DIR=/private/tmp
curl -fL https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx -o "$KOKORO_DIR/kokoro-v1.0.onnx"
curl -fL https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin -o "$KOKORO_DIR/voices-v1.0.bin"
python scripts/generate_voiceover.py
python scripts/edit_video.py
python scripts/compose.py
```

Run the render and verification commands above. The edit script writes the soundtrack, timed subtitles, storyboard and video clips. The composition script writes index.html and the HTML scenes in compositions/. Direct changes to generated HTML should be made after these scripts run.
