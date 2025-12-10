"use client";

import { useEffect, useState } from "react";
import { Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "../_components/DashboardLayout";
import { useUser } from "@clerk/nextjs";
import { supabase } from "@/lib/supabase";

export default function CreateNewPage() {
  const { user } = useUser();
  const { toast } = useToast();

  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const [isPro, setIsPro] = useState<boolean>(false);


  const fetchUserStatus = async () => {
    if (!user?.id) return;

    try {
      const { data } = await supabase
        .from("user_credits")
        .select("generations_left, is_pro")
        .eq("user_id", user.id)
        .maybeSingle();

      setCredits(data?.generations_left ?? 0);
      setIsPro(data?.is_pro ?? false);
    } catch (err) {
      console.error("Error fetching user status:", err);
    }
  };

  useEffect(() => {
    fetchUserStatus();

    const interval = setInterval(fetchUserStatus, 5000);
    return () => clearInterval(interval);
  }, [user?.id]);

  const generateImage = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Error",
        description: "Please enter a prompt",
        variant: "destructive",
      });
      return;
    }

    if (!isPro && credits !== null && credits <= 0) {
      toast({
        title: "Limit Reached",
        description: "You’ve used all your free generations. Upgrade to Pro to continue.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) throw new Error("Image generation failed");

      const data = await response.json();
      setImage(data.imageUrl);

      await supabase.from("image_history").insert([
        { user_id: user?.id, prompt, url: data.imageUrl },
      ]);

     
      if (!isPro) {
        const { error } = await supabase.rpc("decrement_credits", {
          user_id: user?.id,
        });
        if (!error) setCredits((prev) => (prev !== null ? prev - 1 : null));
      }
    } catch (err) {
      console.error(err);
      toast({
        title: "Error",
        description: "Something went wrong during generation.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <main className="min-h-screen bg-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-purple-800 mb-2 flex justify-center gap-2">
              <Wand2 className="h-8 w-8 text-purple-600" />
              Mantrana AI
            </h1>
            <p className="text-gray-600">
              {isPro
                ? "✨ You are a Pro user. Unlimited generations!"
                : `You have ${credits ?? "-"} free generations left`}
            </p>
          </div>

          <div className="flex gap-4 mb-8">
            <Input
              placeholder="Describe the image you want to create..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="bg-white border-gray-300 text-black"
              disabled={!isPro && credits === 0}
            />
            <Button
              onClick={generateImage}
              disabled={loading || (!isPro && credits === 0)}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {loading ? "Generating..." : "Generate"}
            </Button>
          </div>

          {image ? (
            <Card className="overflow-hidden bg-white border-gray-300">
              <img
                src={image}
                alt={prompt}
                className="w-full h-auto rounded-lg shadow-lg"
              />
              <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-sm text-gray-600">Prompt: {prompt}</p>
                <a
                  href={image}
                  download={`${prompt.trim().toLowerCase().replace(/\s+/g, "_")}.png`}
                  className="px-4 py-2 rounded bg-purple-600 text-white hover:bg-purple-700"
                >
                  ⬇️ Download Image
                </a>
              </div>
            </Card>
          ) : (
            !loading && (
              <div className="text-center p-12 border-2 border-dashed border-gray-300 rounded-lg">
                <p className="text-gray-600">
                  Your generated image will appear here
                </p>
              </div>
            )
          )}
        </div>
      </main>
    </DashboardLayout>
  );
}
