import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { CheckCircle, XCircle } from "lucide-react";
import { unsubscribe } from "../api/client";

export default function Unsubscribe() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const token = searchParams.get("token");

  useEffect(() => {
    const doUnsubscribe = async () => {
      if (!token) {
        setStatus("error");
        return;
      }

      try {
        await unsubscribe(token);
        setStatus("success");
      } catch (error) {
        setStatus("error");
      }
    };

    doUnsubscribe();
  }, [token]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-black border border-border p-12 text-center" data-testid="unsubscribe-page">
        {status === "loading" && (
          <div data-testid="loading-state">
            <div className="font-mono text-primary mb-4">Processing...</div>
            <div className="animate-pulse">|</div>
          </div>
        )}

        {status === "success" && (
          <div data-testid="success-state">
            <CheckCircle className="w-16 h-16 text-primary mx-auto mb-6" strokeWidth={1.5} />
            <h1 className="text-2xl font-mono font-bold text-foreground mb-4">
              UNSUBSCRIBED
            </h1>
            <p className="text-muted-foreground mb-8">
              You won't receive any more Cyborg digest emails.
            </p>
            <button
              onClick={() => navigate("/")}
              className="bg-transparent border border-border text-foreground hover:bg-secondary hover:text-white rounded-none font-mono uppercase tracking-wider px-6 py-4 h-auto text-xs transition-all"
              data-testid="back-home-button"
            >
              Back to Home
            </button>
          </div>
        )}

        {status === "error" && (
          <div data-testid="error-state">
            <XCircle className="w-16 h-16 text-destructive mx-auto mb-6" strokeWidth={1.5} />
            <h1 className="text-2xl font-mono font-bold text-foreground mb-4">
              ERROR
            </h1>
            <p className="text-muted-foreground mb-8">
              Unable to process unsubscribe request. Invalid or expired token.
            </p>
            <button
              onClick={() => navigate("/")}
              className="bg-transparent border border-border text-foreground hover:bg-secondary hover:text-white rounded-none font-mono uppercase tracking-wider px-6 py-4 h-auto text-xs transition-all"
              data-testid="back-home-button"
            >
              Back to Home
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
