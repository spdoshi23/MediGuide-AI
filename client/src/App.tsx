import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { StoreProvider } from "./lib/store";
import Layout from "./components/mg/Layout";
import Home from "./pages/Home";
import Assistant from "./pages/Assistant";
import Doctors from "./pages/Doctors";
import Facilities from "./pages/Facilities";
import DemoDoctors from "./pages/demo/DemoDoctors";
import DemoFacilities from "./pages/demo/DemoFacilities";
import Emergency from "./pages/Emergency";
import Summary from "./pages/Summary";
import MyHealth from "./pages/MyHealth";
import { Safety, Integrations } from "./pages/Info";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/assistant" component={Assistant} />
        <Route path="/doctors" component={Doctors} />
        <Route path="/facilities" component={Facilities} />
        <Route path="/emergency" component={Emergency} />
        <Route path="/summary" component={Summary} />
        <Route path="/my-health" component={MyHealth} />
        <Route path="/safety" component={Safety} />
        <Route path="/integrations" component={Integrations} />
        <Route path="/demo/doctors" component={DemoDoctors} />
        <Route path="/demo/facilities" component={DemoFacilities} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <StoreProvider>
            <Router />
          </StoreProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
export default App;
