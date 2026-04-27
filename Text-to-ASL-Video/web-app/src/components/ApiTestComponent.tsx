import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiService } from "@/services/api";
import { useToast } from "@/hooks/use-toast";

const ApiTestComponent = () => {
  const [healthStatus, setHealthStatus] = useState<string>("");
  const [supportedFormats, setSupportedFormats] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const testHealthCheck = async () => {
    setIsLoading(true);
    try {
      const result = await ApiService.healthCheck();
      setHealthStatus(result.status);
      toast({
        title: "Health Check",
        description: `API Status: ${result.status}`,
      });
    } catch (error) {
      setHealthStatus("Error");
      toast({
        title: "Error",
        description: "Failed to check API health",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const testSupportedFormats = async () => {
    setIsLoading(true);
    try {
      const result = await ApiService.getSupportedFormats();
      if (result.success) {
        setSupportedFormats(result.formats);
        toast({
          title: "Supported Formats",
          description: `Found ${result.formats.length} supported formats`,
        });
      } else {
        setSupportedFormats([]);
        toast({
          title: "Error",
          description: "Failed to get supported formats",
          variant: "destructive",
        });
      }
    } catch (error) {
      setSupportedFormats([]);
      toast({
        title: "Error",
        description: "Failed to get supported formats",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Flask API Test</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Button
            onClick={testHealthCheck}
            disabled={isLoading}
            className="w-full"
          >
            Test Health Check
          </Button>
          {healthStatus && (
            <p className="text-sm mt-2">
              Status: <span className="font-mono">{healthStatus}</span>
            </p>
          )}
        </div>

        <div>
          <Button
            onClick={testSupportedFormats}
            disabled={isLoading}
            className="w-full"
          >
            Get Supported Formats
          </Button>
          {supportedFormats.length > 0 && (
            <div className="mt-2">
              <p className="text-sm font-medium">Supported Formats:</p>
              <ul className="text-sm text-gray-600 mt-1">
                {supportedFormats.map((format) => (
                  <li key={format}>• {format}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="text-xs text-gray-500">
          Make sure your Flask backend is running on localhost:5000
        </div>
      </CardContent>
    </Card>
  );
};

export default ApiTestComponent;
