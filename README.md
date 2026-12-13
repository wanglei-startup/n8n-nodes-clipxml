# n8n-nodes-clipxml

Official n8n community node for [ClipXML](https://clipxml.com) — turn podcast transcripts and Frame.io / Google Docs timestamps into frame-exact **Adobe Premiere Pro XML**, **DaVinci Resolve Marker EDL (01:00:00:00)**, **Final Cut Pro FCPXML 1.10**, **Agency Pitch Sheets**, and **Client Approval Portal Links** with zero 4K video upload.

## Installation

1. In n8n, open **Settings → Community Nodes → Install**.
2. Enter `n8n-nodes-clipxml` and click **Install**.
3. Create a **ClipXML API** credential with a Bearer API key (`cx_live_...`) generated at [clipxml.com/account](https://clipxml.com/account).

## Operations

- **Export NLE Markers + Pitch Sheet (1-Call Pipeline)** (`POST /api/v1/export`): Turn `.srt` / `.vtt` / `.sbv` / Whisper JSON / Premiere `.txt` transcripts into Premiere XML, Resolve EDL, or FCPXML 1.10 + Agency Pitch Sheet + optional Client Review Link.
- **Analyze Transcript (Hooks & Chapters)** (`POST /api/v1/analyze`): Extract 12–15 ranked hooks, Cold Open teasers, and YouTube chapters across 6 AI strategies.
- **Convert Timestamps / Frame.io CSV (0 Credits)** (`POST /api/v1/timestamps`): Convert Frame.io CSV comments, Google Docs, Slack, or Notion timestamps into NLE markers.
- **Create Client Review Link** (`POST /api/v1/reviews`): Mint a shareable `https://clipxml.com/r/:id` client approval link.
- **Calculate Broadcast Timecode (0 Credits)** (`POST /api/v1/timecode`): Exact NTSC 1000/1001 & SMPTE Drop-Frame math across 10 broadcast frame rates.

Supports `usableAsTool: true` for n8n AI Agents.

## Documentation

- Integrations & ready-to-import workflow templates: https://clipxml.com/integrations
- REST API v1 & OpenAPI 3.1 reference: https://clipxml.com/api-docs
