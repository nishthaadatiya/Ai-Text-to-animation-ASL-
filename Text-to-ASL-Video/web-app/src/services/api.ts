// API service for communicating with the Flask backend

const API_BASE_URL = "http://localhost:5000";

export interface ExtractTextResponse {
  success: boolean;
  text?: string;
  filename?: string;
  text_length?: number;
  error?: string;
}

export interface SupportedFormatsResponse {
  success: boolean;
  formats: string[];
  max_file_size_mb: number;
}

export interface HealthCheckResponse {
  status: string;
  message: string;
}

export interface DictionaryEntry {
  phonetic?: string;
  definition?: string;
  synonyms?: string[];
  error?: string;
}

export interface SentenceExample {
  sentence: string;
  error?: string;
}

export interface SentenceExplanation {
  explanation: string;
  error?: string;
}

// Interface for the structured response from the new /api/chat endpoint
export interface LanguageTaskPayload {
  // For definitions
  term?: string;
  phonetic?: string;
  definition?: string;
  synonyms?: string[];
  // For sentence examples
  sentence?: string;
  // For sentence explanations
  explanation?: string;
  // For fallback/unrelated responses
  response?: string;
}

export interface ChatResponse {
  task:
    | "definition"
    | "sentence_example"
    | "sentence_explanation"
    | "unrelated";
  payload: LanguageTaskPayload;
  error?: string;
}

// Interface for the Gradio API video generation response
export interface VideoGenerationResponse {
  status: string;
  videos: string[];
  video_count: number;
  gloss: string;
  cleaned_tokens: string[];
  video_download_url: string;
}

export class ApiService {
  /**
   * Extract text from an uploaded document
   */
  static async extractTextFromFile(file: File): Promise<ExtractTextResponse> {
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${API_BASE_URL}/api/extract-text`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error("Error extracting text:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
      };
    }
  }

  /**
   * Get supported file formats
   */
  static async getSupportedFormats(): Promise<SupportedFormatsResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/supported-formats`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error("Error getting supported formats:", error);
      return {
        success: false,
        formats: [],
        max_file_size_mb: 16,
      };
    }
  }

  /**
   * Health check endpoint
   */
  static async healthCheck(): Promise<HealthCheckResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error("Error checking health:", error);
      return {
        status: "unhealthy",
        message: "API is not responding",
      };
    }
  }

  /**
   * Get a structured response from the AI for a given chat prompt.
   */
  static async getChatResponse(prompt: string): Promise<ChatResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }
      return response.json();
    } catch (error) {
      console.error("Error in getChatResponse:", error);
      const errorMessage =
        error instanceof Error ? error.message : "An unknown error occurred.";
      // Return a structured error response
      return {
        task: "unrelated",
        payload: { response: errorMessage },
        error: errorMessage,
      };
    }
  }

  /**
   * Generate ASL videos from uploaded document using Gradio API
   */
  static async generateASLVideos(
    file: File,
    text: string = "",
    useR2Storage: boolean = true
  ): Promise<VideoGenerationResponse> {
    try {
      // Validate file parameter
      if (!file || !(file instanceof File)) {
        throw new Error("Invalid file parameter provided");
      }

      console.log("File validation passed:", {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified,
      });

      const { Client } = await import("@gradio/client");

      console.log("Connecting to Gradio client...");
      const client = await Client.connect("deenasun/ai-sl-api");

      console.log("About to call predict with:", {
        file: file,
        fileType: typeof file,
        fileConstructor: file.constructor.name,
      });

      // Call the correct endpoint with only the file parameter
      const result = await client.predict("/predict", [
        file, // file parameter only
      ]);

      console.log("Gradio API response:", result);

      // The result contains the response from the Gradio API
      // Based on the actual response structure, it has:
      // - type: "data"
      // - time: timestamp
      // - data: array with the actual response data
      // - endpoint: "/predict"
      // - fn_index: 2
      console.log("Result type:", typeof result);
      console.log("Result structure:", result);

      // Extract the actual response data from the nested structure
      let responseData;
      if (
        result &&
        result.data &&
        Array.isArray(result.data) &&
        result.data.length > 0
      ) {
        // The first element in the data array contains our response
        responseData = result.data[0];
        console.log("Extracted response data:", responseData);
      } else if (Array.isArray(result) && result.length > 0) {
        // Fallback: if it's directly an array
        responseData = result[0];
      } else if (result && typeof result === "object") {
        // Fallback: if it's an object
        responseData = result;
      } else {
        throw new Error("Unexpected response structure from Gradio API");
      }

      console.log("Processed response data:", responseData);

      return responseData as VideoGenerationResponse;
    } catch (error) {
      console.error("Error generating ASL videos:", error);

      // Log more details about the error
      if (error instanceof Error) {
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
      }

      throw new Error(
        error instanceof Error ? error.message : "Failed to generate ASL videos"
      );
    }
  }

  /**
   * Download video from URL and return as blob
   */
  static async downloadVideo(url: string): Promise<Blob> {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.blob();
    } catch (error) {
      console.error("Error downloading video:", error);
      throw new Error(
        error instanceof Error ? error.message : "Failed to download video"
      );
    }
  }

  /**
   * Download video from Cloudflare R2 bucket using credentials
   */
  static async downloadVideoFromR2(videoUrl: string): Promise<Blob> {
    try {
      // Extract the key from the R2 URL
      // URL format: https://pub-b647b3158de6415d84c147060a5cd091.r2.dev/filename.mp4
      const urlParts = videoUrl.split("/");
      const key = urlParts[urlParts.length - 1];

      console.log("Downloading video from R2:", { videoUrl, key });

      // Try multiple approaches to download the video
      let response;

      // First, try with CORS headers
      try {
        response = await fetch(videoUrl, {
          method: "GET",
          headers: {
            Accept: "video/mp4,video/*,*/*;q=0.9",
            "Cache-Control": "no-cache",
          },
          mode: "cors",
        });
      } catch (corsError) {
        console.log("CORS fetch failed, trying without CORS mode:", corsError);

        // Fallback: try without CORS mode
        response = await fetch(videoUrl, {
          method: "GET",
          headers: {
            Accept: "video/mp4,video/*,*/*;q=0.9",
          },
          mode: "no-cors",
        });
      }

      if (!response.ok && response.status !== 0) {
        // status 0 is expected for no-cors
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();

      // Validate that we got a video blob
      if (blob.size === 0) {
        throw new Error("Downloaded video is empty");
      }

      if (!blob.type.includes("video") && !blob.type.includes("mp4")) {
        console.warn("Downloaded blob might not be a video:", blob.type);
      }

      console.log("Successfully downloaded video from R2:", {
        size: blob.size,
        type: blob.type,
        key: key,
      });

      return blob;
    } catch (error) {
      console.error("Error downloading video from R2:", error);

      // If direct download fails, try to create a blob URL as fallback
      try {
        console.log("Attempting fallback download method...");
        const response = await fetch(videoUrl);
        if (response.ok) {
          const blob = await response.blob();
          console.log("Fallback download successful:", {
            size: blob.size,
            type: blob.type,
          });
          return blob;
        }
      } catch (fallbackError) {
        console.error("Fallback download also failed:", fallbackError);
      }

      throw new Error(
        error instanceof Error
          ? error.message
          : "Failed to download video from R2"
      );
    }
  }

  /**
   * Check if a file type is supported
   */
  static isFileTypeSupported(filename: string): boolean {
    const supportedExtensions = [".pdf", ".txt", ".docx", ".doc", ".epub"];
    const extension = filename
      .toLowerCase()
      .substring(filename.lastIndexOf("."));
    return supportedExtensions.includes(extension);
  }
}
