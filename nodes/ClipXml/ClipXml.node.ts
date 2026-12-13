import type { IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription } from "n8n-workflow";

export class ClipXml implements INodeType {
  description: INodeTypeDescription = {
    displayName: "ClipXML",
    name: "clipXml",
    icon: "file:clipxml.svg",
    group: ["transform"],
    version: 1,
    usableAsTool: true,
    subtitle: '={{$parameter["operation"]}}',
    description: "Turn podcast transcripts & Frame.io comments into frame-exact Premiere XML, Resolve EDL & FCPXML 1.10",
    defaults: { name: "ClipXML" },
    inputs: ["main"],
    outputs: ["main"],
    credentials: [{ name: "clipXmlApi", required: true }],
    properties: [
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        options: [
          {
            name: "Export NLE Markers + Pitch Sheet (1-Call Pipeline)",
            value: "export",
            action: "Export NLE markers and pitch sheet",
            description: "Transcript → AI hooks → Premiere XML / Resolve EDL / FCPXML + Pitch Sheet + Review Link",
          },
          {
            name: "Analyze Transcript (Hooks & Chapters)",
            value: "analyze",
            action: "Analyze transcript for hooks and chapters",
            description: "Extract 12–15 ranked hooks, Cold Open teasers & YouTube chapters",
          },
          {
            name: "Convert Timestamps / Frame.io CSV (0 Credits)",
            value: "timestamps",
            action: "Convert timestamps or Frame.io CSV to NLE markers",
            description: "Convert Frame.io CSV, Google Docs, or Slack timestamps into NLE markers",
          },
          {
            name: "Create Client Review Link",
            value: "review",
            action: "Create a client review link",
            description: "Create a shareable /r/:id client approval portal link",
          },
          {
            name: "Calculate Broadcast Timecode (0 Credits)",
            value: "timecode",
            action: "Calculate broadcast SMPTE timecode",
            description: "Convert seconds to exact NTSC 29.97 DF / 23.976 / 01:00:00:00 frames",
          },
        ],
        default: "export",
      },
      {
        displayName: "Transcript Content",
        name: "content",
        type: "string",
        typeOptions: { rows: 6 },
        default: "",
        required: true,
        displayOptions: { show: { operation: ["export", "analyze"] } },
        description: "Raw .srt, .vtt, .sbv, Whisper JSON, or Premiere .txt/.prtranscript text",
      },
      {
        displayName: "Filename",
        name: "filename",
        type: "string",
        default: "episode.srt",
        displayOptions: { show: { operation: ["export", "analyze"] } },
      },
      {
        displayName: "Raw Timestamps / Frame.io CSV",
        name: "rawText",
        type: "string",
        typeOptions: { rows: 6 },
        default: "",
        required: true,
        displayOptions: { show: { operation: ["timestamps"] } },
      },
      {
        displayName: "Target NLE",
        name: "nle",
        type: "options",
        options: [
          { name: "DaVinci Resolve (Marker EDL)", value: "resolve" },
          { name: "Adobe Premiere Pro (XMEML)", value: "premiere" },
          { name: "Final Cut Pro (FCPXML 1.10)", value: "fcp" },
        ],
        default: "resolve",
        displayOptions: { show: { operation: ["export", "timestamps"] } },
      },
      {
        displayName: "Frame Rate",
        name: "fps",
        type: "options",
        options: [
          { name: "23.976 fps (NTSC)", value: "23.976" },
          { name: "24 fps", value: "24" },
          { name: "25 fps (PAL)", value: "25" },
          { name: "29.97 DF", value: "29.97df" },
          { name: "29.97 NDF", value: "29.97" },
          { name: "30 fps", value: "30" },
          { name: "50 fps (PAL)", value: "50" },
          { name: "59.94 DF", value: "59.94df" },
          { name: "59.94 NDF", value: "59.94" },
          { name: "60 fps", value: "60" },
        ],
        default: "23.976",
        displayOptions: { show: { operation: ["export", "timestamps", "timecode"] } },
      },
      {
        displayName: "AI Clip Strategy",
        name: "preset",
        type: "options",
        options: [
          { name: "Viral hook (30–75s)", value: "viral" },
          { name: "B2B argument (45–120s)", value: "b2b" },
          { name: "Story arc (45–90s)", value: "story" },
          { name: "Q&A soundbite (20–60s)", value: "qa" },
          { name: "Client brief (30–120s)", value: "brief" },
          { name: "Topic search (20–120s)", value: "topic" },
        ],
        default: "viral",
        displayOptions: { show: { operation: ["export", "analyze"] } },
      },
      {
        displayName: "Brief / Topic Query",
        name: "query",
        type: "string",
        default: "",
        displayOptions: { show: { operation: ["export", "analyze"] } },
      },
      {
        displayName: "Client / Show Brand",
        name: "clientBrand",
        type: "string",
        default: "",
        displayOptions: { show: { operation: ["export", "timestamps"] } },
      },
      {
        displayName: "Create Client Review Link",
        name: "includeReviewLink",
        type: "boolean",
        default: true,
        displayOptions: { show: { operation: ["export"] } },
      },
      {
        displayName: "Seconds",
        name: "seconds",
        type: "number",
        default: 3600,
        displayOptions: { show: { operation: ["timecode"] } },
      },
      {
        displayName: "Review Title",
        name: "reviewTitle",
        type: "string",
        default: "Episode Clip Review",
        displayOptions: { show: { operation: ["review"] } },
      },
      {
        displayName: "Clips JSON",
        name: "clipsJson",
        type: "json",
        default: "[]",
        displayOptions: { show: { operation: ["review"] } },
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const creds = await this.getCredentials("clipXmlApi");
    const baseUrl = String(creds.baseUrl || "https://clipxml.com").replace(/\/$/, "");
    const out: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const op = this.getNodeParameter("operation", i) as string;
        let path = "/api/v1/export";
        let body: Record<string, unknown> = {};

        if (op === "export") {
          path = "/api/v1/export";
          body = {
            content: this.getNodeParameter("content", i),
            filename: this.getNodeParameter("filename", i),
            nle: this.getNodeParameter("nle", i),
            fps: this.getNodeParameter("fps", i),
            preset: this.getNodeParameter("preset", i),
            query: this.getNodeParameter("query", i) || undefined,
            clientBrand: this.getNodeParameter("clientBrand", i) || undefined,
            includeReviewLink: this.getNodeParameter("includeReviewLink", i),
          };
        } else if (op === "analyze") {
          path = "/api/v1/analyze";
          body = {
            content: this.getNodeParameter("content", i),
            filename: this.getNodeParameter("filename", i),
            preset: this.getNodeParameter("preset", i),
            query: this.getNodeParameter("query", i) || undefined,
          };
        } else if (op === "timestamps") {
          path = "/api/v1/timestamps";
          body = {
            rawText: this.getNodeParameter("rawText", i),
            nle: this.getNodeParameter("nle", i),
            fps: this.getNodeParameter("fps", i),
            clientBrand: this.getNodeParameter("clientBrand", i) || undefined,
          };
        } else if (op === "timecode") {
          path = "/api/v1/timecode";
          body = {
            seconds: this.getNodeParameter("seconds", i),
            fps: this.getNodeParameter("fps", i),
          };
        } else if (op === "review") {
          path = "/api/v1/reviews";
          const raw = this.getNodeParameter("clipsJson", i);
          body = {
            title: this.getNodeParameter("reviewTitle", i),
            clips: typeof raw === "string" ? JSON.parse(raw) : raw,
          };
        }

        const response = await this.helpers.httpRequestWithAuthentication.call(this, "clipXmlApi", {
          method: "POST",
          url: `${baseUrl}${path}`,
          body,
          json: true,
        });
        out.push({ json: response, pairedItem: { item: i } });
      } catch (err) {
        if (this.continueOnFail()) {
          out.push({
            json: { error: err instanceof Error ? err.message : String(err) },
            pairedItem: { item: i },
          });
          continue;
        }
        throw err;
      }
    }

    return [out];
  }
}
