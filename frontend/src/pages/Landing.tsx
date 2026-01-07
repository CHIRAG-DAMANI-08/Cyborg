import { useState } from "react";
import { Clock, Mail, Database, Zap } from "lucide-react";
import SubscribeForm from "../components/SubscribeForm";
import { toast } from "sonner";

export default function Landing() {
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <div className="fixed inset-0 opacity-[0.02] pointer-events-none z-0"
           style={{
             backgroundImage: `url('data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="1"%3E%3Cpath d="M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')`
           }}>
      </div>

      <div className="relative z-10">
        <div className="border-b border-border bg-background/80 backdrop-blur-md fixed w-full top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="font-mono text-primary text-sm font-bold tracking-widest">
              CYBORG
            </div>
            <a 
              href="/admin"
              className="text-muted-foreground hover:text-primary transition-colors text-sm font-mono"
              data-testid="admin-link"
            >
              [admin]
            </a>
          </div>
        </div>

        <div className="pt-16">
          <div className="grid grid-cols-1 md:grid-cols-12 border-b border-border min-h-[85vh]">
            <div className="md:col-span-7 flex flex-col justify-center p-12 md:p-24 border-r border-border">
              <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-6">
                [ AI-Powered Tech Briefing ]
              </div>
              
              <h1 className="text-5xl md:text-7xl font-bold tracking-tighter font-mono mb-6 leading-none">
                <span className="text-foreground">STAY</span>
                <br />
                <span className="text-primary">INFORMED_</span>
              </h1>
              
              <p className="text-base md:text-lg text-muted-foreground leading-relaxed mb-8 max-w-xl">
                Daily digest from Hacker News, BleepingComputer, and Dark Reading.
                <span className="block mt-2">AI-summarized. Zero noise.</span>
              </p>

              {!showForm ? (
                <button
                  onClick={() => setShowForm(true)}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-none font-mono uppercase tracking-wider px-8 py-6 h-auto text-sm font-bold transition-all active:translate-y-1 w-fit"
                  data-testid="subscribe-button"
                >
                  Subscribe Now
                </button>
              ) : (
                <div className="mt-4" data-testid="subscription-form">
                  <SubscribeForm onSuccess={() => {
                    toast.success("Subscribed to Cyborg! Check your email.");
                    setShowForm(false);
                  }} />
                </div>
              )}
            </div>

            <div className="md:col-span-5 bg-black relative overflow-hidden flex items-center justify-center p-12">
              <div className="font-mono text-xs text-primary/60 space-y-2">
                <div>&gt; Fetching HN stories... <span className="text-primary">[OK]</span></div>
                <div>&gt; Parsing BleepingComputer RSS... <span className="text-primary">[OK]</span></div>
                <div>&gt; Loading Dark Reading feed... <span className="text-primary">[OK]</span></div>
                <div>&gt; Generating AI summaries... <span className="text-primary">[OK]</span></div>
                <div>&gt; Digest ready for delivery_ <span className="animate-pulse">|</span></div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border-b border-border">
            <div className="p-8 md:p-12 border-r border-border group hover:bg-secondary/50 transition-colors" data-testid="feature-sources">
              <Database className="w-8 h-8 text-primary mb-4" strokeWidth={1.5} />
              <h3 className="text-xl font-mono font-bold mb-3 text-foreground">3 SOURCES</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Aggregates from Hacker News, BleepingComputer, and Dark Reading. 
                All signal, no noise.
              </p>
            </div>

            <div className="p-8 md:p-12 border-r border-border group hover:bg-secondary/50 transition-colors" data-testid="feature-ai">
              <Zap className="w-8 h-8 text-primary mb-4" strokeWidth={1.5} />
              <h3 className="text-xl font-mono font-bold mb-3 text-foreground">AI SUMMARIES</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Gemini-powered summaries for each article. Get the essence in seconds.
              </p>
            </div>

            <div className="p-8 md:p-12 group hover:bg-secondary/50 transition-colors" data-testid="feature-schedule">
              <Clock className="w-8 h-8 text-primary mb-4" strokeWidth={1.5} />
              <h3 className="text-xl font-mono font-bold mb-3 text-foreground">YOUR SCHEDULE</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Choose your delivery time. Daily briefing delivered like clockwork.
              </p>
            </div>
          </div>

          <div className="border-t border-border bg-black p-6 text-center">
            <p className="text-xs font-mono text-muted-foreground">
              &copy; {new Date().getFullYear()} Cyborg. Built for developers, by Chirag Damani.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
