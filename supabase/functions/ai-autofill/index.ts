import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { prompt, type } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log(`Processing AI autofill request of type: ${type}`);
    console.log(`Prompt: ${prompt}`);

    let systemPrompt = "";
    let tools: any[] = [];
    let toolChoice: any = undefined;

    if (type === "ride_details") {
      systemPrompt = `You are a helpful assistant that extracts ride details from natural language input. 
Extract the following information if present:
- origin: The starting location/city
- destination: The ending location/city  
- origin_college: The college name at origin if mentioned
- destination_college: The college name at destination if mentioned
- departure_time: The date and time of departure (in ISO 8601 format)
- price_per_seat: Estimated price per seat in USD (default to 25 if not mentioned)
- total_seats: Number of available seats (default to 3 if not mentioned)
- details: Any additional notes about the ride

Be smart about interpreting common phrases like "tomorrow", "next Friday", "morning", etc.`;

      tools = [
        {
          type: "function",
          function: {
            name: "extract_ride_details",
            description: "Extract ride details from the user input",
            parameters: {
              type: "object",
              properties: {
                origin: { type: "string", description: "Starting location" },
                destination: { type: "string", description: "Ending location" },
                origin_college: { type: "string", description: "College at origin" },
                destination_college: { type: "string", description: "College at destination" },
                departure_time: { type: "string", description: "ISO 8601 datetime" },
                price_per_seat: { type: "number", description: "Price per seat in USD" },
                total_seats: { type: "number", description: "Available seats" },
                details: { type: "string", description: "Additional notes" }
              },
              required: ["origin", "destination"]
            }
          }
        }
      ];
      toolChoice = { type: "function", function: { name: "extract_ride_details" } };
    } else if (type === "ride_search") {
      systemPrompt = `You are a helpful assistant that extracts ride search criteria from natural language input.
Extract:
- origin: Starting location
- destination: Ending location
- max_price: Maximum price willing to pay
- preferred_date: Preferred date for the ride`;

      tools = [
        {
          type: "function",
          function: {
            name: "extract_search_criteria",
            description: "Extract ride search criteria from user input",
            parameters: {
              type: "object",
              properties: {
                origin: { type: "string" },
                destination: { type: "string" },
                max_price: { type: "number" },
                preferred_date: { type: "string" }
              },
              required: ["origin", "destination"]
            }
          }
        }
      ];
      toolChoice = { type: "function", function: { name: "extract_search_criteria" } };
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt }
        ],
        tools,
        tool_choice: toolChoice,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add more credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    console.log("AI Response:", JSON.stringify(data));

    // Extract the function call arguments
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall && toolCall.function) {
      const extractedData = JSON.parse(toolCall.function.arguments);
      console.log("Extracted data:", extractedData);
      
      return new Response(JSON.stringify({ success: true, data: extractedData }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: false, error: "Could not extract details" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("AI Autofill error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
