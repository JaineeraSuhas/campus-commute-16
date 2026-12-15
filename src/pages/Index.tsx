import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShaderBackground } from "@/components/ShaderBackground";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const STEPS = [
  {
    title: "A driver posts a trip",
    text: "Where from, where to, when, how many seats and a price per seat. Drivers upload a licence and vehicle details, and an admin approves them before they can post.",
  },
  {
    title: "You find one that fits",
    text: "Search by place, or type what you need in plain English. Filter by price and time, or look at the map.",
  },
  {
    title: "Book a seat",
    text: "One tap. The seat is held for you and the driver is told straight away. Plans change, so you can cancel and the seat goes back.",
  },
  {
    title: "Ride, pay, rate",
    text: "Pay the driver directly. Afterwards you rate the ride, so the next student knows who to trust.",
  },
];

const SAFETY = [
  {
    title: "Drivers are checked first",
    text: "Nobody can post a ride until an admin has approved their licence and vehicle details.",
  },
  {
    title: "Your phone number stays private",
    text: "Riders and drivers talk through a chat attached to each ride. Phone numbers and email addresses are not shown to other students.",
  },
  {
    title: "An SOS button that tells someone",
    text: "It alerts the platform admins and the driver, with your location. It does not call anyone for you, so in an emergency call 112 as well.",
  },
  {
    title: "Ratings keep people honest",
    text: "After every ride you can rate the driver. Public driver profiles show their average and what past riders wrote.",
  },
  {
    title: "Campus-only sign-up",
    text: "Colleges can limit accounts to their own email addresses, so the people in the car are people from your campus.",
  },
];

const FAQ = [
  {
    q: "What does it cost?",
    a: "Humsafar itself charges nothing. The driver sets a price per seat, usually a share of fuel and tolls, and you pay the driver directly. The app shows the amount and tracks the seats, but it never handles your money.",
  },
  {
    q: "Who can join?",
    a: "Students of colleges that have switched on sign-up for their email domain. If your college has not, any email address can sign up for now.",
  },
  {
    q: "Do I need to be a driver to offer a ride?",
    a: "You need to be an approved driver. Submit your licence and vehicle details once; an admin reviews them, and after that you can post rides whenever you like.",
  },
  {
    q: "What if the driver cancels?",
    a: "Every booking on that ride is cancelled automatically and each rider gets a notification, so nobody waits at the gate for a car that is not coming.",
  },
  {
    q: "Is my phone number shared?",
    a: "No. Use the chat on the ride page to agree on a pickup point. Admins can see contact details so they can help in an emergency, and nobody else can.",
  },
];

const Wordmark = () => (
  <Link to="/" className="flex items-center gap-2.5">
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <rect width="26" height="26" rx="7" className="fill-primary" />
      <rect x="5" y="11" width="6" height="4" rx="1" fill="hsl(30 30% 8%)" />
      <rect x="15" y="11" width="6" height="4" rx="1" fill="hsl(30 30% 8%)" />
    </svg>
    <span className="font-display font-bold text-xl tracking-tight">Humsafar</span>
  </Link>
);

const Index = () => {
  return (
    <main className="relative w-full min-h-screen text-foreground overflow-x-hidden">
      <ShaderBackground />

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/70 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Wordmark />
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#how" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#safety" className="hover:text-foreground transition-colors">Safety</a>
            <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/auth">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link to="/auth?mode=signup">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero: the background animation is unchanged */}
      <section className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 text-center pt-24 pb-16">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-5 text-sm uppercase tracking-[0.2em] text-muted-foreground"
        >
          Carpooling for college students
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-5xl md:text-7xl lg:text-8xl font-display font-extrabold leading-[0.95] mb-6"
        >
          Going the same way?
          <br />
          <span className="text-primary">Split the ride.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="max-w-xl text-lg text-muted-foreground mb-9"
        >
          Humsafar puts students heading the same direction in one car: to campus, home for the weekend, or out to the
          airport. Drivers name a price per seat. Riders book in a tap.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <Link to="/rider">
            <Button variant="hero" size="xl" className="w-full sm:w-auto">Find a ride</Button>
          </Link>
          <Link to="/driver">
            <Button variant="hero-outline" size="xl" className="w-full sm:w-auto">Offer a ride</Button>
          </Link>
        </motion.div>

        {/* An example ride, clearly labelled as an example */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mt-14 w-full max-w-md text-left"
        >
          <p className="mb-2 text-center text-xs uppercase tracking-[0.2em] text-muted-foreground">An example ride</p>
          <div className="relative rounded-xl border border-border bg-card/90 backdrop-blur-sm">
            <div className="flex items-center justify-between px-5 pt-4 text-sm text-muted-foreground">
              <span>Friday, 7:30 AM</span>
              <span>3 of 4 seats left</span>
            </div>
            <div className="px-5 pt-3 pb-5 flex items-center gap-3">
              <div className="min-w-0">
                <p className="font-display font-bold text-xl leading-tight">RVCE</p>
                <p className="text-xs text-muted-foreground">Mysore Road</p>
              </div>
              <div className="flex-1 flex items-center gap-1" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-primary" />
                <span className="flex-1 border-t border-dashed border-muted-foreground/50" />
                <span className="h-2 w-2 rounded-full border border-primary" />
              </div>
              <div className="min-w-0 text-right">
                <p className="font-display font-bold text-xl leading-tight">Majestic</p>
                <p className="text-xs text-muted-foreground">Bus stand</p>
              </div>
            </div>
            <div className="relative border-t border-dashed border-border">
              <span className="absolute -left-2 -top-2 h-4 w-4 rounded-full bg-background" aria-hidden="true" />
              <span className="absolute -right-2 -top-2 h-4 w-4 rounded-full bg-background" aria-hidden="true" />
              <div className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="text-sm font-medium">Ananya, RVCE</p>
                  <p className="text-xs text-muted-foreground">Approved driver</p>
                </div>
                <p className="font-display font-bold text-2xl">
                  ₹60 <span className="text-sm font-normal text-muted-foreground">/ seat</span>
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Everything below sits on a solid background so the motion stays a hero-only moment */}
      <div className="relative z-10 bg-background">
        {/* How it works */}
        <section id="how" className="py-24 px-4 border-t border-border">
          <div className="container mx-auto max-w-5xl">
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-3">How a ride works</h2>
            <p className="text-muted-foreground max-w-xl mb-14">From an empty seat to a shared ride in four steps.</p>
            <ol className="grid gap-10 md:grid-cols-4">
              {STEPS.map((step, i) => (
                <li key={step.title} className="border-t border-foreground/20 pt-4">
                  <span className="font-display text-4xl font-extrabold text-primary">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 mb-2 text-lg font-semibold">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Safety */}
        <section id="safety" className="py-24 px-4 border-t border-border bg-card/40">
          <div className="container mx-auto max-w-5xl grid gap-12 md:grid-cols-[1fr_1.6fr]">
            <div>
              <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">Safety, in plain terms</h2>
              <p className="text-muted-foreground">
                What the app actually does today, and what it does not. We would rather tell you than overpromise.
              </p>
            </div>
            <dl className="divide-y divide-border border-y border-border">
              {SAFETY.map((item) => (
                <div key={item.title} className="py-5">
                  <dt className="font-semibold mb-1">{item.title}</dt>
                  <dd className="text-sm leading-relaxed text-muted-foreground">{item.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Money */}
        <section className="py-24 px-4 border-t border-border">
          <div className="container mx-auto max-w-3xl text-center">
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-5">
              You pay for the seat.<br className="hidden md:block" /> <span className="text-primary">Nothing else.</span>
            </h2>
            <p className="text-lg text-muted-foreground">
              No booking fee, no subscription. The driver sets the price, you settle up in person, and Humsafar just
              keeps track of who is sitting where.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-24 px-4 border-t border-border bg-card/40">
          <div className="container mx-auto max-w-3xl">
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-10">Questions people ask</h2>
            <Accordion type="single" collapsible className="w-full">
              {FAQ.map((item, i) => (
                <AccordionItem key={item.q} value={`q${i}`}>
                  <AccordionTrigger className="text-left text-base">{item.q}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed">{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* Call to action */}
        <section className="py-24 px-4 border-t border-border">
          <div className="container mx-auto max-w-3xl text-center">
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-8">Heading to campus tomorrow?</h2>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/auth?mode=signup">
                <Button size="xl" className="w-full sm:w-auto">Create an account</Button>
              </Link>
              <Link to="/auth">
                <Button variant="hero-outline" size="xl" className="w-full sm:w-auto">Sign in</Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-border py-10 px-4">
          <div className="container mx-auto max-w-5xl flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
            <Wordmark />
            <div className="flex gap-6">
              <a href="#how" className="hover:text-foreground">How it works</a>
              <a href="#safety" className="hover:text-foreground">Safety</a>
              <a href="#faq" className="hover:text-foreground">FAQ</a>
              <Link to="/auth" className="hover:text-foreground">Sign in</Link>
            </div>
            <p>© {new Date().getFullYear()} Humsafar</p>
          </div>
        </footer>
      </div>
    </main>
  );
};

export default Index;
