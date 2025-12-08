import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShaderBackground } from "@/components/ShaderBackground";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Car, Users, MapPin, DollarSign, Bell, Instagram, Clock, Shield, Star, Zap, CheckCircle, ArrowRight } from "lucide-react";

const fadeInUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6 }
  })
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } }
};

const Index = () => {
  return (
    <main className="relative w-full min-h-screen text-foreground overflow-x-hidden">
      <ShaderBackground />

      {/* Navigation */}
      <motion.nav 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6 }}
        className="fixed top-0 left-0 right-0 z-50 glass"
      >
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
      </motion.nav>

      {/* Hero Section */}
      <section className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 text-center pt-16">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="mb-6 inline-flex items-center rounded-full border border-border bg-secondary/50 backdrop-blur-sm px-4 py-1.5 text-sm text-muted-foreground"
        >
          <span className="mr-2 h-2 w-2 rounded-full bg-primary animate-pulse"></span>
          Real-time Campus Commute
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="text-5xl md:text-7xl lg:text-8xl font-display font-bold tracking-tight mb-6"
        >
          <span className="gradient-text-white">College</span>
          <br />
          <span className="gradient-text">Carpool</span>
        </motion.h1>
        
        <motion.p 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="max-w-xl text-lg md:text-xl text-muted-foreground mb-10"
        >
          Save money, meet students, and commute smarter. 
          The AI-powered ride sharing platform for your campus.
        </motion.p>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.6 }}
          className="flex flex-col sm:flex-row gap-4"
        >
          <Link to="/rider">
            <Button variant="hero" size="xl" className="w-full sm:w-auto group">
              <Users className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
              I Need a Ride
            </Button>
          </Link>
          <Link to="/driver">
            <Button variant="hero-outline" size="xl" className="w-full sm:w-auto group">
              <Car className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
              I'm Driving
            </Button>
          </Link>
        </motion.div>

        {/* Stats */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.8 }}
          className="mt-16 flex flex-wrap justify-center gap-8 md:gap-12 text-muted-foreground text-sm uppercase tracking-widest"
        >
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
        </motion.div>

        {/* Scroll indicator */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-6 h-10 border-2 border-muted-foreground/30 rounded-full flex justify-center pt-2"
          >
            <div className="w-1 h-2 bg-primary rounded-full" />
          </motion.div>
        </motion.div>
      </section>

      {/* Trusted By Section */}
      <section className="relative z-10 py-16 px-4 border-y border-border/50">
        <div className="container mx-auto">
          <motion.p 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center text-muted-foreground text-sm uppercase tracking-widest mb-8"
          >
            Trusted by students at top universities
          </motion.p>
          <motion.div 
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-50"
          >
            {["MIT", "Stanford", "Harvard", "UCLA", "NYU", "Berkeley"].map((uni) => (
              <span key={uni} className="text-xl md:text-2xl font-display font-bold text-muted-foreground">
                {uni}
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 py-24 px-4">
        <div className="container mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">
              Everything You Need
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Built specifically for college students, with features that make sharing rides easy, safe, and affordable.
            </p>
          </motion.div>

          <motion.div 
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {[
              { icon: MapPin, title: "Find Rides", description: "Search rides between colleges with real-time availability", color: "text-blue-400" },
              { icon: DollarSign, title: "Custom Pricing", description: "Set your own price per seat and split costs fairly", color: "text-green-400" },
              { icon: Bell, title: "Ride Alerts", description: "Get notified instantly when matching trips are posted", color: "text-yellow-400" },
              { icon: Clock, title: "Real-time Updates", description: "Track ride status and receive live notifications", color: "text-purple-400" },
              { icon: Instagram, title: "Easy Contact", description: "Connect via Instagram to coordinate your ride", color: "text-pink-400" },
              { icon: Users, title: "Ride History", description: "View all your past rides as driver or passenger", color: "text-cyan-400" },
              { icon: Car, title: "Dual Dashboard", description: "Manage rides as both driver and passenger", color: "text-orange-400" },
              { icon: Shield, title: "Flexible Rides", description: "Cancel or modify rides anytime with ease", color: "text-emerald-400" }
            ].map((feature, index) => (
              <motion.div 
                key={index}
                variants={fadeInUp}
                custom={index}
                className="glass rounded-xl p-6 card-hover group"
              >
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <feature.icon className={`w-6 h-6 ${feature.color}`} />
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative z-10 py-24 px-4 bg-gradient-to-b from-transparent via-card/30 to-transparent">
        <div className="container mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">
              How It Works
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Get started in minutes. It's simple, safe, and designed for students.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {/* For Riders */}
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="glass rounded-2xl p-8 border-2 border-blue-500/20 hover:border-blue-500/40 transition-colors"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-2xl">For Riders</h3>
                  <p className="text-sm text-muted-foreground">Find your perfect ride</p>
                </div>
              </div>
              <ol className="space-y-4">
                {[
                  "Enter your pickup location and destination",
                  "Browse available rides or create a ride alert",
                  "Contact the driver via Instagram to coordinate",
                  "Split the cost and enjoy the ride!"
                ].map((step, i) => (
                  <motion.li 
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-3"
                  >
                    <span className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-500/20 text-blue-400 text-sm font-bold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="text-muted-foreground pt-0.5">{step}</span>
                  </motion.li>
                ))}
              </ol>
              <Link to="/rider" className="mt-6 inline-block">
                <Button variant="outline" className="group border-blue-500/30 hover:border-blue-500 hover:bg-blue-500/10">
                  Start as Rider
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </motion.div>

            {/* For Drivers */}
            <motion.div 
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="glass rounded-2xl p-8 border-2 border-emerald-500/20 hover:border-emerald-500/40 transition-colors"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <Car className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-2xl">For Drivers</h3>
                  <p className="text-sm text-muted-foreground">Share your journey</p>
                </div>
              </div>
              <ol className="space-y-4">
                {[
                  "Post your upcoming trip with available seats",
                  "Set your price per seat",
                  "Connect with passengers",
                  "Share the journey and earn back your gas money"
                ].map((step, i) => (
                  <motion.li 
                    key={i}
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-3"
                  >
                    <span className="flex-shrink-0 w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 text-sm font-bold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="text-muted-foreground pt-0.5">{step}</span>
                  </motion.li>
                ))}
              </ol>
              <Link to="/driver" className="mt-6 inline-block">
                <Button variant="outline" className="group border-emerald-500/30 hover:border-emerald-500 hover:bg-emerald-500/10">
                  Start as Driver
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="relative z-10 py-24 px-4">
        <div className="container mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">
              Loved by Students
            </h2>
            <p className="text-muted-foreground">See what our community has to say</p>
          </motion.div>

          <motion.div 
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto"
          >
            {[
              { name: "Sarah M.", college: "MIT", text: "Saved so much money commuting home for breaks. Met some amazing people too!", rating: 5 },
              { name: "Jake R.", college: "Stanford", text: "As a driver, I've offset most of my gas costs. The AI features make posting rides super easy.", rating: 5 },
              { name: "Emma L.", college: "UCLA", text: "The ride alerts are a game changer. Never miss a ride home anymore!", rating: 5 }
            ].map((testimonial, i) => (
              <motion.div 
                key={i}
                variants={fadeInUp}
                custom={i}
              >
                <Card className="glass h-full">
                  <CardContent className="p-6">
                    <div className="flex gap-1 mb-4">
                      {[...Array(testimonial.rating)].map((_, j) => (
                        <Star key={j} className="w-4 h-4 fill-primary text-primary" />
                      ))}
                    </div>
                    <p className="text-muted-foreground mb-4">"{testimonial.text}"</p>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                        <span className="text-primary font-semibold">{testimonial.name[0]}</span>
                      </div>
                      <div>
                        <p className="font-medium text-sm">{testimonial.name}</p>
                        <p className="text-xs text-muted-foreground">{testimonial.college}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Benefits */}
      <section className="relative z-10 py-24 px-4 bg-gradient-to-b from-transparent to-card/50">
        <div className="container mx-auto max-w-4xl">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">
              Why College Carpool?
            </h2>
          </motion.div>

          <motion.div 
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-4"
          >
            {[
              { icon: Zap, title: "AI-Powered", desc: "Smart auto-fill makes posting and searching rides effortless" },
              { icon: Shield, title: "Student Verified", desc: "Only verified college students can use the platform" },
              { icon: DollarSign, title: "Fair Pricing", desc: "Transparent cost splitting ensures everyone pays their share" },
              { icon: CheckCircle, title: "Flexible", desc: "Cancel or modify rides anytime without penalties" }
            ].map((benefit, i) => (
              <motion.div 
                key={i}
                variants={fadeInUp}
                custom={i}
                className="glass rounded-xl p-6 flex items-center gap-6 group hover:border-primary/30 transition-colors"
              >
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                  <benefit.icon className="w-7 h-7 text-primary" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-lg mb-1">{benefit.title}</h3>
                  <p className="text-muted-foreground">{benefit.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 py-24 px-4">
        <div className="container mx-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass rounded-3xl p-8 md:p-16 text-center max-w-4xl mx-auto animated-border relative overflow-hidden"
          >
            {/* Decorative elements */}
            <div className="absolute top-0 left-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-0 w-40 h-40 bg-primary/5 rounded-full blur-3xl" />
            
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-4 relative">
              Ready to Start Sharing Rides?
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto relative">
              Join thousands of college students saving money and making new friends on their commute.
            </p>
            <Link to="/auth?mode=signup">
              <Button variant="glow" size="xl" className="relative">
                Create Free Account
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border py-12 px-4">
        <div className="container mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Car className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-display font-bold text-lg">College Carpool</span>
            </div>
            
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <Link to="/auth" className="hover:text-foreground transition-colors">Sign In</Link>
              <Link to="/auth?mode=signup" className="hover:text-foreground transition-colors">Sign Up</Link>
            </div>
          </div>
          
          <div className="mt-8 pt-8 border-t border-border/50 text-center text-sm text-muted-foreground">
            © 2024 College Carpool. Built for students, by students.
          </div>
        </div>
      </footer>
    </main>
  );
};

export default Index;
