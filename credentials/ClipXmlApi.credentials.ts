import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, Icon, INodeProperties } from "n8n-workflow";

export class ClipXmlApi implements ICredentialType {
  name = "clipXmlApi";
  displayName = "ClipXML API";
  icon: Icon = { light: "file:clipxml.svg", dark: "file:clipxml.svg" };
  documentationUrl = "https://clipxml.com/api-docs";
  properties: INodeProperties[] = [
    {
      displayName: "API Key",
      name: "apiKey",
      type: "string",
      typeOptions: { password: true },
      default: "",
      placeholder: "cx_live_...",
      description: "Create a Bearer API key at https://clipxml.com/account",
      required: true,
    },
    {
      displayName: "Base URL",
      name: "baseUrl",
      type: "string",
      default: "https://clipxml.com",
      description: "ClipXML API origin (override only for self-hosted deployments)",
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: "generic",
    properties: {
      headers: {
        Authorization: "=Bearer {{$credentials.apiKey}}",
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: "={{$credentials.baseUrl}}",
      url: "/api/v1/me",
      method: "GET",
    },
  };
}
