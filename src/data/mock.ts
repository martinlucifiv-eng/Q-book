export type CategoryId =
  | "beauty"
  | "healthcare"
  | "education"
  | "fitness"
  | "home"
  | "automotive"
  | "events"
  | "professional";

export interface Category {
  id: CategoryId;
  name: string;
  icon: string;
  blurb: string;
  count: number;
}

export interface Service {
  id: string;
  name: string;
  duration: number; // minutes
  price: number;
  description: string;
}

export interface Review {
  id: string;
  author: string;
  initials: string;
  date: string;
  rating: number;
  text: string;
  criteria: { punctuality: number; quality: number; value: number };
}

export interface Provider {
  id: string;
  name: string;
  category: CategoryId;
  tagline: string;
  about: string;
  city: string;
  area: string;
  distanceKm: number;
  rating: number;
  reviewCount: number;
  startingPrice: number;
  verified: boolean;
  availability: "today" | "tomorrow" | "this-week";
  tags: string[];
  hue: number;
  services: Service[];
  reviews: Review[];
  hours: string;
  phone: string;
  /** Present only for live (database-backed) listings. */
  live?: boolean;
  openDays?: string[];
  openTime?: string;
  closeTime?: string;
}

export const categories: Category[] = [
  { id: "beauty", name: "Beauty", icon: "Scissors", blurb: "Salons, spa & grooming", count: 1840 },
  { id: "healthcare", name: "Healthcare", icon: "Stethoscope", blurb: "Clinics, dentists, labs", count: 1210 },
  { id: "education", name: "Education", icon: "GraduationCap", blurb: "Tutors & coaching", count: 960 },
  { id: "fitness", name: "Fitness", icon: "Dumbbell", blurb: "Gyms, yoga, trainers", count: 780 },
  { id: "home", name: "Home Services", icon: "Wrench", blurb: "Repairs & cleaning", count: 2310 },
  { id: "automotive", name: "Automotive", icon: "Car", blurb: "Service & detailing", count: 640 },
  { id: "events", name: "Events", icon: "PartyPopper", blurb: "Photo, decor, catering", count: 520 },
  { id: "professional", name: "Professional", icon: "Briefcase", blurb: "CA, legal, consulting", count: 430 },
];

export const cities = ["Chandigarh", "New Delhi", "Bangalore", "Mumbai", "Pune", "Jaipur"];

export const popularSearches = [
  "Hair spa near me",
  "Dentist in Sector 17",
  "IELTS coaching",
  "AC service",
  "Yoga classes",
  "Car detailing",
  "Wedding photographer",
];

function mkReviews(seed: string, names: [string, string][], texts: string[]): Review[] {
  return names.map(([author, initials], i) => ({
    id: `${seed}-r${i}`,
    author,
    initials,
    date: ["2 days ago", "1 week ago", "3 weeks ago", "last month"][i % 4]!,
    rating: [5, 4, 5, 4][i % 4]!,
    text: texts[i % texts.length]!,
    criteria: {
      punctuality: [5, 4, 5, 5][i % 4]!,
      quality: [5, 5, 4, 4][i % 4]!,
      value: [4, 4, 5, 5][i % 4]!,
    },
  }));
}

const genericReviews = [
  "Booked through Q and the whole thing took two minutes. Staff was warm and the work was spotless.",
  "Fair pricing and no upselling. Turned up right on time, which is rare.",
  "Third visit now. Consistent quality and they remember your preferences.",
  "Slightly crowded on weekends, but the results were worth the wait.",
  "Very professional setup, clean space, and transparent billing.",
];

export const providers: Provider[] = [
  {
    id: "lumiere-salon",
    name: "Lumière Salon & Spa",
    category: "beauty",
    tagline: "Unisex salon · Sector 17, Chandigarh",
    about:
      "A boutique unisex salon in the heart of Sector 17 offering hair, skin and spa therapies with L'Oréal and Kérastase product lines. Our senior stylists have over a decade of experience across Delhi and Mumbai studios.",
    city: "Chandigarh",
    area: "Sector 17",
    distanceKm: 1.2,
    rating: 4.8,
    reviewCount: 1284,
    startingPrice: 399,
    verified: true,
    availability: "today",
    tags: ["Walk-ins", "Bridal", "Home service"],
    hue: 12,
    hours: "10:00 AM – 9:00 PM",
    phone: "+91 98140 22119",
    services: [
      { id: "s1", name: "Haircut & Styling", duration: 45, price: 599, description: "Consultation, wash, precision cut and blow-dry finish." },
      { id: "s2", name: "Hair Spa (Kérastase)", duration: 60, price: 1499, description: "Deep-conditioning ritual with scalp massage." },
      { id: "s3", name: "Gold Facial", duration: 75, price: 2199, description: "Brightening facial with 24k gold serum and massage." },
      { id: "s4", name: "Bridal Makeup Trial", duration: 120, price: 4999, description: "Full look trial with HD base and draping." },
      { id: "s5", name: "Classic Manicure", duration: 40, price: 399, description: "Shaping, cuticle care and polish." },
    ],
    reviews: mkReviews("lumiere", [["Simran Kaur", "SK"], ["Rohit Bansal", "RB"], ["Aditi Sharma", "AS"], ["Nikhil Verma", "NV"]], genericReviews),
  },
  {
    id: "smilecraft-dental",
    name: "SmileCraft Dental Studio",
    category: "healthcare",
    tagline: "Dental clinic · Sector 35, Chandigarh",
    about:
      "A digital dentistry clinic led by Dr. Meera Anand (MDS, Prosthodontics) with intra-oral scanning, same-day crowns and painless RCT protocols. Sterilisation is B-class autoclave certified.",
    city: "Chandigarh",
    area: "Sector 35",
    distanceKm: 3.4,
    rating: 4.9,
    reviewCount: 642,
    startingPrice: 300,
    verified: true,
    availability: "today",
    tags: ["Insurance", "Emergency", "EMI"],
    hue: 200,
    hours: "9:30 AM – 7:30 PM",
    phone: "+91 90411 78320",
    services: [
      { id: "s1", name: "Dental Consultation", duration: 20, price: 300, description: "Full oral exam with digital X-ray review." },
      { id: "s2", name: "Scaling & Polishing", duration: 45, price: 1200, description: "Ultrasonic cleaning and stain removal." },
      { id: "s3", name: "Root Canal (Single Sitting)", duration: 90, price: 5500, description: "Rotary endodontics with post-op care kit." },
      { id: "s4", name: "Teeth Whitening", duration: 60, price: 7999, description: "In-clinic Zoom whitening, up to 6 shades." },
    ],
    reviews: mkReviews("smile", [["Harpreet Singh", "HS"], ["Kavya Nair", "KN"], ["Arjun Mehta", "AM"], ["Ritu Goyal", "RG"]], genericReviews),
  },
  {
    id: "apex-ielts",
    name: "Apex IELTS & Career Academy",
    category: "education",
    tagline: "Coaching institute · Sector 34, Chandigarh",
    about:
      "IELTS, PTE and spoken English training with British Council certified trainers. Batches capped at 12 students with weekly mock tests and one-on-one speaking practice.",
    city: "Chandigarh",
    area: "Sector 34",
    distanceKm: 2.6,
    rating: 4.7,
    reviewCount: 389,
    startingPrice: 0,
    verified: true,
    availability: "tomorrow",
    tags: ["Free demo", "Weekend batch", "Online"],
    hue: 265,
    hours: "7:00 AM – 8:00 PM",
    phone: "+91 88720 44561",
    services: [
      { id: "s1", name: "Free Demo Class", duration: 60, price: 0, description: "Sit in on a live band-7 targeted session." },
      { id: "s2", name: "IELTS Diagnostic Test", duration: 120, price: 500, description: "Full-length mock with band prediction." },
      { id: "s3", name: "1:1 Speaking Coaching", duration: 45, price: 1200, description: "Personalised fluency and pronunciation drill." },
      { id: "s4", name: "Full IELTS Course (6 weeks)", duration: 60, price: 14999, description: "All four modules, materials included." },
    ],
    reviews: mkReviews("apex", [["Gurleen Dhillon", "GD"], ["Sahil Chopra", "SC"], ["Pooja Rani", "PR"], ["Manav Gill", "MG"]], genericReviews),
  },
  {
    id: "iron-yard-fitness",
    name: "Iron Yard Strength Club",
    category: "fitness",
    tagline: "Gym & personal training · Indiranagar, Bangalore",
    about:
      "A strength-first training floor with certified S&C coaches, InBody assessments and small-group barbell classes. Physio on call twice a week.",
    city: "Bangalore",
    area: "Indiranagar",
    distanceKm: 4.1,
    rating: 4.6,
    reviewCount: 512,
    startingPrice: 499,
    verified: true,
    availability: "today",
    tags: ["Trial pass", "Open 5 AM", "Personal training"],
    hue: 40,
    hours: "5:00 AM – 11:00 PM",
    phone: "+91 80456 21170",
    services: [
      { id: "s1", name: "Day Trial Pass", duration: 90, price: 499, description: "Full floor access plus a coach walkthrough." },
      { id: "s2", name: "InBody Composition Scan", duration: 30, price: 800, description: "Segmental analysis with a coach debrief." },
      { id: "s3", name: "Personal Training Session", duration: 60, price: 1500, description: "One-on-one programmed session." },
      { id: "s4", name: "Monthly Membership", duration: 30, price: 3500, description: "Unlimited floor and group classes." },
    ],
    reviews: mkReviews("iron", [["Vikram Rao", "VR"], ["Ananya Iyer", "AI"], ["Faisal Khan", "FK"], ["Deepa Menon", "DM"]], genericReviews),
  },
  {
    id: "freshnest-home",
    name: "FreshNest Home Care",
    category: "home",
    tagline: "Cleaning & repairs · Dwarka, New Delhi",
    about:
      "Background-verified technicians for deep cleaning, appliance repair and pest control across Delhi NCR. 30-day service warranty on every job.",
    city: "New Delhi",
    area: "Dwarka",
    distanceKm: 5.8,
    rating: 4.5,
    reviewCount: 2043,
    startingPrice: 349,
    verified: true,
    availability: "today",
    tags: ["Same day", "Verified staff", "Warranty"],
    hue: 155,
    hours: "8:00 AM – 8:00 PM",
    phone: "+91 99106 33482",
    services: [
      { id: "s1", name: "AC Service & Gas Check", duration: 60, price: 549, description: "Deep coil clean, gas pressure and drainage check." },
      { id: "s2", name: "Full Home Deep Clean (2BHK)", duration: 240, price: 3499, description: "Kitchen, bathrooms, floors and balconies." },
      { id: "s3", name: "Plumbing Visit", duration: 45, price: 349, description: "Inspection and minor fixes; parts billed extra." },
      { id: "s4", name: "Pest Control (General)", duration: 90, price: 1899, description: "Odourless herbal treatment with 3-month cover." },
    ],
    reviews: mkReviews("fresh", [["Neha Bhatia", "NB"], ["Sandeep Yadav", "SY"], ["Isha Kapoor", "IK"], ["Rakesh Tiwari", "RT"]], genericReviews),
  },
  {
    id: "torque-motors",
    name: "Torque Motor Works",
    category: "automotive",
    tagline: "Multi-brand garage · Peenya, Bangalore",
    about:
      "Multi-brand car service with OEM-grade diagnostics, ceramic coating bay and pickup-drop within 12 km. Live job-card updates on WhatsApp.",
    city: "Bangalore",
    area: "Peenya",
    distanceKm: 7.3,
    rating: 4.4,
    reviewCount: 731,
    startingPrice: 1499,
    verified: false,
    availability: "tomorrow",
    tags: ["Pickup & drop", "Genuine parts"],
    hue: 250,
    hours: "9:00 AM – 7:00 PM",
    phone: "+91 80229 91145",
    services: [
      { id: "s1", name: "Basic Service Package", duration: 180, price: 2999, description: "Engine oil, filters, top-ups and 25-point check." },
      { id: "s2", name: "Wheel Alignment & Balancing", duration: 60, price: 1499, description: "3D alignment with printed report." },
      { id: "s3", name: "Ceramic Coating", duration: 480, price: 18999, description: "9H coating with 2-year warranty." },
      { id: "s4", name: "AC Cooling Repair", duration: 120, price: 3499, description: "Leak test, gas refill and cabin filter." },
    ],
    reviews: mkReviews("torque", [["Mohit Jain", "MJ"], ["Sneha Reddy", "SR"], ["Imran Sheikh", "IS"], ["Ravi Kulkarni", "RK"]], genericReviews),
  },
  {
    id: "shaadi-lens",
    name: "ShaadiLens Studios",
    category: "events",
    tagline: "Wedding photography · Hauz Khas, New Delhi",
    about:
      "Candid wedding and pre-wedding photography with a five-member crew, drone coverage and a 30-day album turnaround. Shot 180+ weddings across North India.",
    city: "New Delhi",
    area: "Hauz Khas",
    distanceKm: 6.2,
    rating: 4.9,
    reviewCount: 268,
    startingPrice: 24999,
    verified: true,
    availability: "this-week",
    tags: ["Drone", "Album included", "Travels"],
    hue: 330,
    hours: "By appointment",
    phone: "+91 98718 55402",
    services: [
      { id: "s1", name: "Portfolio Consultation", duration: 45, price: 0, description: "Studio walkthrough and package planning." },
      { id: "s2", name: "Pre-Wedding Shoot (Half Day)", duration: 300, price: 24999, description: "Two locations, 80 edited images." },
      { id: "s3", name: "Wedding Day Coverage", duration: 600, price: 89999, description: "Candid + traditional crew with drone." },
      { id: "s4", name: "Engagement Coverage", duration: 240, price: 34999, description: "Photo and cinematic highlight reel." },
    ],
    reviews: mkReviews("shaadi", [["Tanya Malhotra", "TM"], ["Abhishek Rana", "AR"], ["Priya Sethi", "PS"], ["Karan Ahuja", "KA"]], genericReviews),
  },
  {
    id: "ledgerly-ca",
    name: "Ledgerly Chartered Accountants",
    category: "professional",
    tagline: "CA & tax advisory · Sector 8, Chandigarh",
    about:
      "Chartered accountants handling ITR filing, GST compliance and startup incorporation for 900+ clients. Dedicated relationship manager on every retainer.",
    city: "Chandigarh",
    area: "Sector 8",
    distanceKm: 2.1,
    rating: 4.8,
    reviewCount: 194,
    startingPrice: 999,
    verified: true,
    availability: "tomorrow",
    tags: ["Online", "Startup friendly"],
    hue: 220,
    hours: "10:00 AM – 6:30 PM",
    phone: "+91 97790 41288",
    services: [
      { id: "s1", name: "ITR Filing (Salaried)", duration: 30, price: 999, description: "Form 16 based filing with review call." },
      { id: "s2", name: "GST Registration", duration: 45, price: 2499, description: "End-to-end application and follow-up." },
      { id: "s3", name: "Company Incorporation", duration: 60, price: 11999, description: "Pvt Ltd setup including DIN and MOA." },
      { id: "s4", name: "Advisory Call", duration: 30, price: 1500, description: "Thirty minutes with a partner CA." },
    ],
    reviews: mkReviews("ledger", [["Nitin Saluja", "NS"], ["Meenal Arora", "MA"], ["Jaspreet Sodhi", "JS"], ["Varun Puri", "VP"]], genericReviews),
  },
  {
    id: "glow-room",
    name: "The Glow Room",
    category: "beauty",
    tagline: "Skin clinic · Koramangala, Bangalore",
    about:
      "Dermatologist-supervised skin and laser clinic offering hydrafacials, chemical peels and laser hair reduction with US-FDA approved machines.",
    city: "Bangalore",
    area: "Koramangala",
    distanceKm: 3.9,
    rating: 4.7,
    reviewCount: 856,
    startingPrice: 1999,
    verified: true,
    availability: "today",
    tags: ["Dermatologist", "Laser", "EMI"],
    hue: 350,
    hours: "11:00 AM – 8:00 PM",
    phone: "+91 80674 12093",
    services: [
      { id: "s1", name: "Hydrafacial", duration: 60, price: 3499, description: "Six-step resurfacing with hydration boost." },
      { id: "s2", name: "Chemical Peel", duration: 45, price: 1999, description: "Glycolic or mandelic peel per skin type." },
      { id: "s3", name: "Laser Hair Reduction (Full Face)", duration: 40, price: 2999, description: "Diode laser session with cooling." },
      { id: "s4", name: "Dermat Consultation", duration: 20, price: 800, description: "Skin analysis and treatment plan." },
    ],
    reviews: mkReviews("glow", [["Shruti Pillai", "SP"], ["Aman Grover", "AG"], ["Divya Suresh", "DS"], ["Rhea Dsouza", "RD"]], genericReviews),
  },
  {
    id: "sunrise-physio",
    name: "Sunrise Physiotherapy",
    category: "healthcare",
    tagline: "Physio & rehab · Sector 22, Chandigarh",
    about:
      "Sports injury rehabilitation, post-surgery physiotherapy and dry needling by MPT-qualified therapists. Home visits available across Tricity.",
    city: "Chandigarh",
    area: "Sector 22",
    distanceKm: 1.8,
    rating: 4.6,
    reviewCount: 311,
    startingPrice: 700,
    verified: false,
    availability: "today",
    tags: ["Home visit", "Sports injury"],
    hue: 180,
    hours: "8:00 AM – 8:00 PM",
    phone: "+91 96461 70034",
    services: [
      { id: "s1", name: "Assessment Session", duration: 40, price: 700, description: "Movement screen and treatment plan." },
      { id: "s2", name: "Physiotherapy Session", duration: 45, price: 900, description: "Manual therapy plus guided exercise." },
      { id: "s3", name: "Dry Needling", duration: 30, price: 1200, description: "Trigger point release for chronic pain." },
      { id: "s4", name: "Home Visit (Tricity)", duration: 60, price: 1500, description: "Therapist visits your residence." },
    ],
    reviews: mkReviews("sunrise", [["Baljeet Kaur", "BK"], ["Yash Thakur", "YT"], ["Naina Bedi", "NB"], ["Sameer Wadhwa", "SW"]], genericReviews),
  },
  {
    id: "clean-drive-detailing",
    name: "CleanDrive Detailing",
    category: "automotive",
    tagline: "Doorstep detailing · Sector 45, Chandigarh",
    about:
      "Doorstep car spa using waterless wash technology, interior steam sanitisation and paint correction. Serves Chandigarh, Mohali and Panchkula.",
    city: "Chandigarh",
    area: "Sector 45",
    distanceKm: 4.6,
    rating: 4.5,
    reviewCount: 428,
    startingPrice: 799,
    verified: true,
    availability: "today",
    tags: ["Doorstep", "Eco-friendly"],
    hue: 210,
    hours: "8:00 AM – 9:00 PM",
    phone: "+91 78370 66512",
    services: [
      { id: "s1", name: "Express Exterior Wash", duration: 45, price: 799, description: "Waterless wash and tyre dressing." },
      { id: "s2", name: "Interior Steam Clean", duration: 120, price: 2499, description: "Seats, carpets and dashboard sanitisation." },
      { id: "s3", name: "Paint Correction", duration: 300, price: 8999, description: "Two-stage polish to remove swirl marks." },
    ],
    reviews: mkReviews("cleandrive", [["Parth Mahajan", "PM"], ["Ekta Singla", "ES"], ["Hardik Sood", "HS"], ["Renu Pandey", "RP"]], genericReviews),
  },
  {
    id: "little-scholars",
    name: "Little Scholars Learning Hub",
    category: "education",
    tagline: "Kids tutoring · Whitefield, Bangalore",
    about:
      "Personalised after-school tutoring for grades 1–10 across CBSE and ICSE boards, plus abacus and robotics clubs on weekends.",
    city: "Bangalore",
    area: "Whitefield",
    distanceKm: 8.4,
    rating: 4.7,
    reviewCount: 156,
    startingPrice: 600,
    verified: false,
    availability: "this-week",
    tags: ["CBSE", "ICSE", "Weekend clubs"],
    hue: 100,
    hours: "3:00 PM – 8:00 PM",
    phone: "+91 80559 30288",
    services: [
      { id: "s1", name: "Trial Tutoring Session", duration: 45, price: 0, description: "Meet the tutor and assess level." },
      { id: "s2", name: "Maths Tutoring (per class)", duration: 60, price: 600, description: "Concept building with worksheets." },
      { id: "s3", name: "Science Tutoring (per class)", duration: 60, price: 650, description: "Board-aligned with lab explainers." },
      { id: "s4", name: "Robotics Club (monthly)", duration: 90, price: 2400, description: "Four weekend build sessions." },
    ],
    reviews: mkReviews("scholars", [["Lakshmi Prasad", "LP"], ["Ganesh Murthy", "GM"], ["Swati Joshi", "SJ"], ["Bhavesh Patel", "BP"]], genericReviews),
  },
];

export function getProvider(id: string) {
  return providers.find((p) => p.id === id);
}

export const availabilityLabel: Record<Provider["availability"], string> = {
  today: "Available today",
  tomorrow: "Next slot tomorrow",
  "this-week": "Booking this week",
};

export function formatINR(value: number) {
  if (value === 0) return "Free";
  return "₹" + value.toLocaleString("en-IN");
}

export function providerGradient(hue: number) {
  return `linear-gradient(135deg, oklch(0.72 0.15 ${hue}), oklch(0.52 0.17 ${(hue + 45) % 360}))`;
}
