import { Link } from "react-router-dom";
import { ShaderBackground } from "@/components/ShaderBackground";
import { Button } from "@/components/ui/button";
import { Car, Users, MapPin, DollarSign, Bell, Instagram, Clock, Shield } from "lucide-react";

const Index = () => {
  return (
    <main className="relative w-full min-h-screen text-foreground overflow-x-hidden">
      <ShaderBackground />

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Car className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-lg">College Carpool</span>
          </Link>
          
          <div className="flex items-center gap-4">
            <Link to="/auth">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link to="/auth?mode=signup">
              <Button variant="default" size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 text-center pt-16">
        <div className="animate-slide-up opacity-0 stagger-1 mb-6 inline-flex items-center rounded-full border border-border bg-secondary/50 backdrop-blur-sm px-4 py-1.5 text-sm text-muted-foreground">
          <span className="mr-2 h-2 w-2 rounded-full bg-primary animate-pulse"></span>
          Real-time Campus Commute
        </div>

        <h1 className="animate-slide-up opacity-0 stagger-2 text-5xl md:text-7xl lg:text-8xl font-display font-bold tracking-tight mb-6">
          <span className="gradient-text-white">College</span>
          <br />
          <span className="gradient-text">Carpool</span>
        </h1>
        
        <p className="animate-slide-up opacity-0 stagger-3 max-w-xl text-lg md:text-xl text-muted-foreground mb-10">
          Save money, meet students, and commute smarter. 
          The AI-powered ride sharing platform for your campus.
        </p>

        <div className="animate-slide-up opacity-0 stagger-4 flex flex-col sm:flex-row gap-4">
          <Link to="/rider">
            <Button variant="hero" size="xl" className="w-full sm:w-auto">
              <Users className="mr-2 h-5 w-5" />
              I Need a Ride
            </Button>
          </Link>
          <Link to="/driver">
            <Button variant="hero-outline" size="xl" className="w-full sm:w-auto">
              <Car className="mr-2 h-5 w-5" />
              I'm Driving
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="animate-slide-up opacity-0 stagger-5 mt-16 flex flex-wrap justify-center gap-8 md:gap-12 text-muted-foreground text-sm uppercase tracking-widest">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            <span>Verified Students</span>
          </div>
          <div className="hidden md:block">•</div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-primary" />
            <span>Split Costs</span>
          </div>
          <div className="hidden md:block">•</div>
          <div className="flex items-center gap-2">
            <Instagram className="w-4 h-4 text-primary" />
            <span>Instagram Connect</span>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 py-24 px-4">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              Everything You Need
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Built specifically for college students, with features that make sharing rides easy, safe, and affordable.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: MapPin,
                title: "Find Rides",
                description: "Search rides between colleges with real-time availability"
              },
              {
                icon: DollarSign,
                title: "Custom Pricing",
                description: "Set your own price per seat and split costs fairly"
              },
              {
                icon: Bell,
                title: "Ride Alerts",
                description: "Get notified instantly when matching trips are posted"
              },
              {
                icon: Clock,
                title: "Real-time Updates",
                description: "Track ride status and receive live notifications"
              },
              {
                icon: Instagram,
                title: "Easy Contact",
                description: "Connect via Instagram to coordinate your ride"
              },
              {
                icon: Users,
                title: "Ride History",
                description: "View all your past rides as driver or passenger"
              },
              {
                icon: Car,
                title: "Dual Dashboard",
                description: "Manage rides as both driver and passenger"
              },
              {
                icon: Shield,
                title: "Flexible Rides",
                description: "Cancel or modify rides anytime with ease"
              }
            ].map((feature, index) => (
              <div 
                key={index} 
                className="glass rounded-xl p-6 card-hover"
              >
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative z-10 py-24 px-4 bg-gradient-to-b from-transparent to-card/50">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              How It Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-5xl mx-auto">
            {/* For Riders */}
            <div className="glass rounded-2xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                  <Users className="w-5 h-5 text-primary-foreground" />
                </div>
                <h3 className="font-display font-bold text-xl">For Riders</h3>
              </div>
              <ol className="space-y-4">
                {[
                  "Enter your pickup location and destination",
                  "Browse available rides or create a ride alert",
                  "Contact the driver via Instagram to coordinate",
                  "Split the cost and enjoy the ride!"
                ].map((step, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-sm font-medium flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="text-muted-foreground">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* For Drivers */}
            <div className="glass rounded-2xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                  <Car className="w-5 h-5 text-primary-foreground" />
                </div>
                <h3 className="font-display font-bold text-xl">For Drivers</h3>
              </div>
              <ol className="space-y-4">
                {[
                  "Post your upcoming trip with available seats",
                  "Set your price per seat",
                  "Connect with passengers",
                  "Share the journey and earn back your gas money"
                ].map((step, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary text-sm font-medium flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="text-muted-foreground">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 py-24 px-4">
        <div className="container mx-auto">
          <div className="glass rounded-3xl p-8 md:p-16 text-center max-w-4xl mx-auto animated-border">
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">
              Ready to Start Sharing Rides?
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
              Join thousands of college students saving money and making new friends on their commute.
            </p>
            <Link to="/auth?mode=signup">
              <Button variant="glow" size="xl">
                Create Free Account
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border py-8 px-4">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <Car className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-semibold">College Carpool</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2024 College Carpool. Built for students, by students.
          </p>
        </div>
      </footer>
    </main>
  );
};

export default Index;
