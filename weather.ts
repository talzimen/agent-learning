import type Anthropic from "@anthropic-ai/sdk";

export const weatherTool: Anthropic.Tool = {
  name: "get_weather",
  description:
    "Get the current weather for a city. Use this whenever the user asks about " +
    "current weather somewhere.",
  input_schema: {
    type: "object",
    properties: {
      city: {
        type: "string",
        description: "City name, e.g. 'Paris' or 'Tel Aviv'",
      },
    },
    required: ["city"],
  },
};

export const getWeather = (city: string): string => {
  if (city === "Atlantis") throw new Error(`City not found: ${city}`); 
  return JSON.stringify({ location: city, temperature_c: 24, conditions: "sunny" });
};
