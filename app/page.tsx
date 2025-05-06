"use client";

import { useState } from "react";
import { Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const generateImage = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Error",
        description: "Please enter a prompt",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate image");
      }

      const data = await response.json();
      setImage(`${data.imageUrl}`);
      
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4 flex items-center justify-center gap-2">
            <Wand2 className="h-8 w-8" />
            Mantrana AI
          </h1>
          <p className="text-gray-400 text-lg">
            Transform your imagination into stunning visuals with AI
          </p>
        </div>

        <div className="flex gap-4 mb-8">
          <Input
            placeholder="Describe the image you want to create..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="bg-gray-800 border-gray-700 text-white"
          />
          <Button
            onClick={generateImage}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {loading ? "Generating..." : "Generate"}
          </Button>
        </div>

        {image && (
          <Card className="overflow-hidden bg-gray-800 border-gray-700">
            <img
              src={image}
              alt={prompt}
              className="w-full h-auto rounded-lg shadow-lg"
            />
            <div className="p-4">
              <p className="text-sm text-gray-400">Prompt: {prompt}</p>
            </div>
          </Card>
        )}

        {!image && !loading && (
          <div className="text-center p-12 border-2 border-dashed border-gray-700 rounded-lg">
            <p className="text-gray-400">
              Your generated image will appear here
            </p>
          </div>
        )}
      </div>
    </main>
  );
}