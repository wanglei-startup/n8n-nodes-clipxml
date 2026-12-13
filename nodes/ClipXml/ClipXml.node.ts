import {
  NodeApiError,
  NodeConnectionTypes,
  type IExecuteFunctions,
  type INodeExecutionData,
  type INodeType,
  type INodeTypeDescription,
  type JsonObject,
} from "n8n-workflow";

export class ClipXml implements INodeType {
  description: INodeTypeDescription = {
    displayName: "ClipXML",
    name: "clipXml",
    icon: { light: "file:clipxml.svg", dark: "file:clipxml.svg" },
    group: ["transform"],
    version: 1,
    usableAsTool: true,
    subtitle: '={{$parameter["operation"]}}',
    description: "Turn podcast transcripts and Frame.io comments into frame-exact Premiere XML, Resolve EDL, and FCPXML 1.10",
    defaults: { name: "ClipXML" },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: "clipXmlApi", required: true }],
    properties: [
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        options: [
          {
            name: "Analyze Transcript (Hooks & Chapters)",
            value: "analyze",
            action: "Analyze transcript for hooks and chapters",
            description: "Extract 12-15 ranked hooks, Cold Open teasers, and YouTube chapters",
          },
          {
            name: "Calculate Broadcast Timecode (0 Credits)",
            value: "timecode",
            action: "Calculate broadcast timecode",
            description: "Convert seconds to exact NTSC 29.97 DF / 23.976 / 01:00:00:00 frames",
          },
          {
            name: "Convert Timestamps / Frame.io CSV (0 Credits)",
            value: "timestamps",
            action: "Convert timestamps to marker file",
            description: "Convert Frame.io CSV, Google Docs, or Slack timestamps into NLE markers",
          },
          {
            name: "Create Client Review Link",
            value: "review",
            action: "Create a client review link",
            description: "Create a shareable client approval portal link",
          },
          {
            name: "Export NLE Markers + Pitch Sheet (1-Call Pipeline)",
            value: "export",
            action: "Export marker file and pitch sheet",
            description: "Turn a transcript into Premiere XML, Resolve EDL, or FCPXML plus Pitch Sheet and Review Link",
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
        required: true,
        options: [
          { name: "Adobe Premiere Pro (XMEML)", value: "premiere" },
          { name: "DaVinci Resolve (Marker EDL)", value: "resolve" },
          { name: "Final Cut Pro (FCPXML 1.10)", value: "fcp" },
        ],
        default: "resolve",
        displayOptions: { show: { operation: ["export", "timestamps"] } },
      },
      {
        displayName: "Frame Rate",
        name: "fps",
        type: "options",
        required: true,
        options: [
          { name: "23.976 FPS (NTSC)", value: "23.976" },
          { name: "24 FPS", value: "24" },
          { name: "25 FPS (PAL)", value: "25" },
          { name: "29.97 DF", value: "29.97df" },
          { name: "29.97 NDF", value: "29.97" },
          { name: "30 FPS", value: "30" },
          { name: "50 FPS (PAL)", value: "50" },
          { name: "59.94 DF", value: "59.94df" },
          { name: "59.94 NDF", value: "59.94" },
          { name: "60 FPS", value: "60" },
        ],
        default: "23.976",
        displayOptions: { show: { operation: ["export", "timestamps", "timecode"] } },
      },
      {
        displayName: "Seconds",
        name: "seconds",
        type: "number",
        required: true,
        default: 3600,
        displayOptions: { show: { operation: ["timecode"] } },
      },
      {
        displayName: "Review Title",
        name: "reviewTitle",
        type: "string",
        required: true,
        default: "Episode Clip Review",
        displayOptions: { show: { operation: ["review"] } },
      },
      {
        displayName: "Clips JSON",
        name: "clipsJson",
        type: "json",
        required: true,
        default: "[]",
        displayOptions: { show: { operation: ["review"] } },
      },
      {
        displayName: "Additional Fields",
        name: "additionalFields",
        type: "collection",
        placeholder: "Add Field",
        default: {},
        displayOptions: { show: { operation: ["export", "analyze", "timestamps"] } },
        options: [
          {
            displayName: "AI Clip Strategy",
            name: "preset",
            type: "options",
            options: [
              { name: "B2B Argument (45-120s)", value: "b2b" },
              { name: "Client Brief (30-120s)", value: "brief" },
              { name: "Q&A Soundbite (20-60s)", value: "qa" },
              { name: "Story Arc (45-90s)", value: "story" },
              { name: "Topic Search (20-120s)", value: "topic" },
              { name: "Viral Hook (30-75s)", value: "viral" },
            ],
            default: "viral",
          },
          {
            displayName: "Brief or Topic Query",
            name: "query",
            type: "string",
            default: "",
          },
          {
            displayName: "Client or Show Brand",
            name: "clientBrand",
            type: "string",
            default: "",
          },
          {
            displayName: "Create Client Review Link",
            name: "includeReviewLink",
            type: "boolean",
            default: true,
          },
          {
            displayName: "Filename",
            name: "filename",
            type: "string",
            default: "episode.srt",
          },
        ],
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
        const additional = this.getNodeParameter("additionalFields", i, {}) as Record<string, unknown>;
        const filename = typeof additional.filename === "string" && additional.filename ? additional.filename : "episode.srt";
        const preset = typeof additional.preset === "string" && additional.preset ? additional.preset : "viral";
        const query = typeof additional.query === "string" && additional.query ? additional.query : undefined;
        const clientBrand = typeof additional.clientBrand === "string" && additional.clientBrand ? additional.clientBrand : undefined;
        const includeReviewLink = additional.includeReviewLink !== undefined ? Boolean(additional.includeReviewLink) : true;

        let path = "/api/v1/export";
        let body: Record<string, unknown> = {};

        if (op === "export") {
          path = "/api/v1/export";
          body = {
            content: this.getNodeParameter("content", i),
            filename,
            nle: this.getNodeParameter("nle", i),
            fps: this.getNodeParameter("fps", i),
            preset,
            query,
            clientBrand,
            includeReviewLink,
          };
        } else if (op === "analyze") {
          path = "/api/v1/analyze";
          body = {
            content: this.getNodeParameter("content", i),
            filename,
            preset,
            query,
          };
        } else if (op === "timestamps") {
          path = "/api/v1/timestamps";
          body = {
            rawText: this.getNodeParameter("rawText", i),
            nle: this.getNodeParameter("nle", i),
            fps: this.getNodeParameter("fps", i),
            clientBrand,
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
        throw new NodeApiError(this.getNode(), err as JsonObject, { itemIndex: i });
      }
    }

    return [out];
  }
}
