# BGM — J. S. Bach, Inventions 1–6 (BWV 772–777)

The six MP3 files are newly synthesized keyboard renderings, **not** copied recordings. The underlying compositions are Johann Sebastian Bach's two-part inventions, written circa 1720–1723. The historical musical source for all six is the public-domain **Bach-Gesellschaft Ausgabe, Band 3**, edited by **Carl Ferdinand Becker (1804–1877)**, **Leipzig: Breitkopf & Härtel, 1853**, pp. 1–18 for the 15 Inventions. This edition is more than 95 years old.
Historical-edition catalogue: [IMSLP — 15 Inventions, BWV 772–786](https://imslp.org/wiki/15_Inventions%2C_BWV_772-786_%28Bach%2C_Johann_Sebastian%29), [Bach-Gesellschaft Ausgabe catalogue](https://imslp.org/wiki/Bach-Gesellschaft_Ausgabe).

The machine-readable note source is the Mutopia Project's LilyPond/MIDI transcription of that historical edition. The per-piece source field explicitly states "Bach-Gesellschaft" in each downloaded LilyPond file and on its catalogue page. MIDI is used only for written note pitch, timing, and note-off events; no existing audio recording, audio preview or imported sample is used. The custom synth creates each keyboard tone procedurally, with a small amount of room reflection, slight tempo adjustment, and independent dynamics. The code does not add melodic passages.

## Credits and terms

| Audio file | Work | Score encoding source | Encoding credit / terms |
| --- | --- | --- | --- |
| invention-1.mp3 | BWV 772, C major | [Mutopia item 40](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=40) | jeff covey; CC BY-SA 3.0 |
| invention-2.mp3 | BWV 773, C minor | [Mutopia item 58](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=58) | Allen Garvin; Public Domain |
| invention-3.mp3 | BWV 774, D major | [Mutopia item 70](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=70) | Allen Garvin; Public Domain |
| invention-4.mp3 | BWV 775, D minor | [Mutopia item 67](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=67) | Allen Garvin; Public Domain |
| invention-5.mp3 | BWV 776, E-flat major | [Mutopia item 55](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=55) | Allen Garvin; Public Domain |
| invention-6.mp3 | BWV 777, E major | [Mutopia item 159](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=159) | jeff covey; CC BY-SA 3.0 |

The Mutopia Project identifies all six transcriptions as Bach-Gesellschaft source. For 1 and 6, the current encoding catalogue carries a Creative Commons Attribution-ShareAlike 3.0 notice, and its change history lists conversion to LilyPond 2.11 syntax on 2008-06-15 ([No. 1 change history](https://www.mutopiaproject.org/ftp/BachJS/BWV772/bach-invention-01/bach-invention-01.log), [No. 6 change history](https://www.mutopiaproject.org/ftp/BachJS/BWV777/bach-invention-06/bach-invention-06.log)). The corresponding MP3s are therefore distributed with attribution and on the same [CC BY-SA 3.0 Unported terms](https://creativecommons.org/licenses/by-sa/3.0/), insofar as any rights attach to the encoding or its adaptations. No. 2–5 use Public Domain encodings. The music files are separate from application source code; the historical compositions remain public domain.

Adaptation changes: new procedural keyboard rendering, modest tempo scaling, mild spatial reflections, loudness normalisation, and MP3 compression. Please preserve the attribution and license link when redistributing the tracks. No claim of ownership over Bach's compositions.
 
Suggested app credit:
> J. S. Bach (1685–1750), Inventions 1–6, BWV 772–777; historical score: Bach-Gesellschaft Ausgabe, Band 3 (1853), Carl Ferdinand Becker, Leipzig: Breitkopf & Härtel. Digital note transcriptions: Mutopia Project, jeff covey (Nos. 1, 6, CC BY-SA 3.0), Allen Garvin (Nos. 2–5, Public Domain). Newly synthesized keyboard renderings; no existing recording used. https://www.mutopiaproject.org/ · https://creativecommons.org/licenses/by-sa/3.0/

## Rendering verification

All six source MIDI and LilyPond files are saved in the source folder along with a reproducible render script (SHA-256 hashes and note counts in render-metadata.json). MP3s use stereo 44.1 kHz, 96 kb/s, target -20 LUFS. Exact measured duration and loudness are appended below.

| MP3 | Duration | Integrated loudness | True peak |
| --- | ---: | ---: | ---: |
| invention-1.mp3 | 75.21s | -20.3 LUFS | -8.3 dBFS |
| invention-2.mp3 | 106.58s | -20.1 LUFS | -9.9 dBFS |
| invention-3.mp3 | 74.71s | -20.4 LUFS | -10.9 dBFS |
| invention-4.mp3 | 57.44s | -20.4 LUFS | -11.1 dBFS |
| invention-5.mp3 | 81.74s | -20.4 LUFS | -11.3 dBFS |
| invention-6.mp3 | 147.78s | -20.3 LUFS | -10.5 dBFS |

All six MP3 files decoded to completion without errors.
