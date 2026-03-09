import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Onboard from "./pages/Onboard";
import Success from "./pages/Success";
import Verify from "./pages/Verify";
import Admin from "./pages/Admin";
import Status from "./pages/Status";
import Renew from "./pages/Renew";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/onboard" component={Onboard} />
      <Route path="/success" component={Success} />
      <Route path="/verify/:token" component={Verify} />
      <Route path="/admin" component={Admin} />
      <Route path="/status" component={Status} />
      <Route path="/renew" component={Renew} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
