export const HERO_IMAGE =
  'https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&w=1920&q=85'

export const POPULAR_DESTINATIONS = [
  {
    name: 'Goa',
    region: 'West India',
    category: 'India',
    tagline: 'Golden beaches, water sports, coastal shacks & peaceful sunset coves.',
    budget_hint: '₹18k–₹30k',
    duration: '4–5 Days',
    badge: 'Beaches & Sunset',
    image:
      'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80',
    fallbackImage: '/static/images/dest-goa.svg',
    prompt:
      'Plan a 5-day trip to Goa for 2 people with a budget of ₹30,000. I like beaches, adventure activities, local food, and peaceful places.',
  },
  {
    name: 'Manali',
    region: 'Himachal Pradesh',
    category: 'India',
    tagline: 'Snow-kissed Himalayan valleys, mountain cafes, trekking & river views.',
    budget_hint: '₹20k–₹35k',
    duration: '4–5 Days',
    badge: 'Mountains & Trek',
    image:
      'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80',
    fallbackImage: '/static/images/dest-manali.svg',
    prompt:
      'Plan a 5-day trip to Manali from Delhi for 2 people with a budget of ₹28,000. We love mountains, adventure activities, nature, and cozy cafes.',
  },
  {
    name: 'Kerala',
    region: 'South India',
    category: 'India',
    tagline: 'Mirror-like Alleppey backwaters, Munnar tea hills & spice-rich cuisine.',
    budget_hint: '₹22k–₹40k',
    duration: '5–6 Days',
    badge: 'Backwaters & Nature',
    image:
      'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=900&q=80',
    fallbackImage: '/static/images/dest-kerala.svg',
    prompt:
      'Plan a 5-day trip to Kerala for 2 people with a budget of ₹32,000. We want backwaters, nature, relaxation, and local food.',
  },
  {
    name: 'Jaipur',
    region: 'Rajasthan',
    category: 'India',
    tagline: 'Royal sandstone palaces, vibrant bazaars, forts & rich heritage.',
    budget_hint: '₹15k–₹28k',
    duration: '3–4 Days',
    badge: 'Heritage & Culture',
    image:
      'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=900&q=80',
    fallbackImage: '/static/images/dest-jaipur.svg',
    prompt:
      'Plan a 4-day trip to Jaipur from Mumbai for 2 people with a budget of ₹22,000. Interested in heritage, culture, shopping, and local food.',
  },
  {
    name: 'Kashmir',
    region: 'Jammu & Kashmir',
    category: 'India',
    tagline: 'Serene Dal Lake shikaras, alpine meadows of Gulmarg & snowy peaks.',
    budget_hint: '₹28k–₹50k',
    duration: '5–6 Days',
    badge: 'Paradise on Earth',
    image:
      'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=900&q=80',
    fallbackImage: '/static/images/dest-ladakh.svg',
    prompt:
      'Plan a 5-day trip to Kashmir from Delhi for 2 people with a budget of ₹38,000. We love scenic nature, Dal Lake, peaceful places, and local Kashmiri food.',
  },
  {
    name: 'Hyderabad',
    region: 'Telangana',
    category: 'India',
    tagline: 'Historic Charminar, Golconda Fort, royal palaces & iconic biryani.',
    budget_hint: '₹12k–₹22k',
    duration: '3 Days',
    badge: 'Royal Food & History',
    image:
      'https://images.unsplash.com/photo-1620766182966-c6eb5ed2b788?auto=format&fit=crop&w=900&q=80',
    fallbackImage: '/static/images/dest-jaipur.svg',
    prompt:
      'Plan a 3-day trip to Hyderabad for 2 people with a budget of ₹16,000. Interested in heritage sites, local food, biryani, markets, and sunset views.',
  },
  {
    name: 'Bali',
    region: 'Indonesia',
    category: 'International',
    tagline: 'Emerald rice terraces, clifftop temples, turquoise surf & wellness retreats.',
    budget_hint: '₹55k–₹95k',
    duration: '5–7 Days',
    badge: 'Tropical Escape',
    image:
      'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80',
    fallbackImage: '/static/images/dest-goa.svg',
    prompt:
      'Plan a 6-day trip to Bali from Bengaluru for 2 people with a budget of ₹85,000. We love beaches, peaceful nature, temples, cafes, and wellness.',
  },
  {
    name: 'Paris',
    region: 'France',
    category: 'International',
    tagline: 'Timeless art museums, Seine river cruises, charming cafes & Eiffel glow.',
    budget_hint: '₹1.2L–₹2.1L',
    duration: '5 Days',
    badge: 'Art & Romance',
    image:
      'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=80',
    fallbackImage: '/static/images/dest-jaipur.svg',
    prompt:
      'Plan a 5-day trip to Paris for 2 people with a budget of ₹1,80,000. We love heritage, art, romantic spots, cafes, and scenic evening walks.',
  },
  {
    name: 'Switzerland',
    region: 'Europe',
    category: 'International',
    tagline: 'Crystal alpine lakes, panoramic mountain trains & storybook villages.',
    budget_hint: '₹1.6L–₹2.6L',
    duration: '6–7 Days',
    badge: 'Alpine Luxury',
    image:
      'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=900&q=80',
    fallbackImage: '/static/images/dest-manali.svg',
    prompt:
      'Plan a 6-day trip to Switzerland for 2 people with a budget of ₹2,20,000. We love mountains, scenic train journeys, lakes, photography, and peaceful villages.',
  },
  {
    name: 'Dubai',
    region: 'UAE',
    category: 'International',
    tagline: 'Futuristic skyline, desert safari adventures, luxury souks & marina cruises.',
    budget_hint: '₹65k–₹1.2L',
    duration: '4–5 Days',
    badge: 'Skyline & Desert',
    image:
      'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80',
    fallbackImage: '/static/images/dest-goa.svg',
    prompt:
      'Plan a 5-day trip to Dubai from Mumbai for 2 people with a budget of ₹95,000. We love desert safari, shopping, skyline views, adventure, and local food.',
  },
]

export const TRAVEL_PREFERENCES = [
  'Beaches',
  'Adventure Activities',
  'Local Food',
  'Peaceful & Quiet',
  'Mountains',
  'Nature & Scenic',
  'Heritage & Culture',
  'Spiritual & Temples',
  'Water Sports',
  'Sunset Views',
  'Photography',
  'Nightlife',
  'Shopping',
  'Wellness & Spa',
  'Romantic',
  'Family Friendly',
]

export const TRAVEL_STYLES = [
  { value: 'Balanced Explorer', label: 'Balanced Explorer', desc: 'Mix of sights & rest' },
  { value: 'Budget Backpacker', label: 'Budget Backpacker', desc: 'Max value, low cost' },
  { value: 'Comfort & Leisure', label: 'Comfort & Leisure', desc: 'Relaxed, curated pace' },
  { value: 'Luxury Escape', label: 'Luxury Escape', desc: 'Premium stays & dining' },
  { value: 'Slow & Peaceful', label: 'Slow & Peaceful', desc: 'Calm, unhurried days' },
  { value: 'Fast-Paced Adventure', label: 'Fast-Paced Adventure', desc: 'Packed thrill seeker' },
]

export const ACCOMMODATION_OPTIONS = [
  { value: '', label: 'AI Recommended' },
  { value: 'Budget / Hostel', label: 'Budget / Hostel' },
  { value: 'Homestay', label: 'Cozy Homestay' },
  { value: 'Mid-Range Hotel', label: 'Mid-Range Hotel' },
  { value: 'Boutique Stay', label: 'Boutique Stay' },
  { value: 'Luxury Resort', label: 'Luxury Resort' },
]

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'INR (₹)', fxFromInr: 1 },
  { code: 'USD', symbol: '$', label: 'USD ($)', fxFromInr: 1 / 84 },
  { code: 'EUR', symbol: '€', label: 'EUR (€)', fxFromInr: 1 / 91 },
  { code: 'GBP', symbol: '£', label: 'GBP (£)', fxFromInr: 1 / 106 },
  { code: 'AED', symbol: 'AED ', label: 'AED', fxFromInr: 1 / 23 },
  { code: 'SGD', symbol: 'S$', label: 'SGD (S$)', fxFromInr: 1 / 63 },
]

export const AGENT_PIPELINE = [
  {
    node: 'travel_analysis',
    featureTitle: 'AI Trip Planning',
    name: 'Travel Planner Agent',
    role: 'Understands natural-language goals and validates dates, budget, style & traveller preferences.',
    color: 'from-sky-500 to-blue-600',
  },
  {
    node: 'flight_research',
    featureTitle: 'Flight Research',
    name: 'Flight Research Agent',
    role: 'Queries AviationStack API for verified schedules — never fabricates fares or availability.',
    color: 'from-blue-500 to-indigo-600',
  },
  {
    node: 'hotel_research',
    featureTitle: 'Hotel Recommendations',
    name: 'Hotel Research Agent',
    role: 'Uses Tavily Search to discover stays matched to your location, style & budget range.',
    color: 'from-indigo-500 to-purple-600',
  },
  {
    node: 'itinerary_planning',
    featureTitle: 'Travel Itinerary Generation',
    name: 'Itinerary Generation Agent',
    role: 'Builds realistic day-by-day plans balancing travel distance, dining & local culture.',
    color: 'from-purple-500 to-fuchsia-600',
  },
  {
    node: 'budget_estimation',
    featureTitle: 'Budget Management',
    name: 'Budget Estimation Agent',
    role: 'Calculates transparent category expenses and suggests smart savings if over budget.',
    color: 'from-cyan-500 to-ocean-600',
  },
  {
    node: 'final_recommendation',
    featureTitle: 'Destination Research',
    name: 'Recommendation Agent',
    role: 'Synthesizes highlights, safety guidance, and insider tips into your final travel blueprint.',
    color: 'from-violet-500 to-purple-700',
  },
]

export const TRAVEL_STATS = [
  { value: '6', label: 'Coordinated AI Agents', sub: 'Orchestrated by LangGraph' },
  { value: '10+', label: 'Curated Destinations', sub: 'India & International' },
  { value: '100%', label: 'Transparent Data', sub: 'Zero fabricated prices' },
  { value: '< 10s', label: 'Real-Time Streaming', sub: 'Live SSE workflow updates' },
]

export const TESTIMONIALS = [
  {
    name: 'Ananya Sharma',
    role: 'Product Designer • Bengaluru',
    trip: '5 Days in Goa',
    quote:
      'TripMate AI turned one sentence into a calm, realistic South Goa itinerary with food stops we would never have found on our own. The budget tracker kept us right under ₹30,000.',
    rating: 5,
    initials: 'AS',
    gradient: 'from-sky-500 to-indigo-600',
  },
  {
    name: 'Rohan Mehta',
    role: 'Software Engineer • Mumbai',
    trip: '6 Days in Kashmir',
    quote:
      'What impressed me most was honesty — instead of fake flight prices, it clearly labeled verified schedules and web-researched stays. Truly feels like a modern AI travel startup.',
    rating: 5,
    initials: 'RM',
    gradient: 'from-indigo-500 to-purple-600',
  },
  {
    name: 'Priya & Karthik',
    role: 'Architects • Hyderabad',
    trip: '5 Days in Bali',
    quote:
      'The day-wise timeline and follow-up AI chat made tweaking our Ubud and Uluwatu days effortless. Exported it to Markdown and shared it right away.',
    rating: 5,
    initials: 'PK',
    gradient: 'from-purple-500 to-pink-500',
  },
]

export const FAQ_ITEMS = [
  {
    q: 'How does TripMate AI generate personalized itineraries?',
    a: 'Your request passes through six specialized LangGraph agents: Travel Planner, Flight Research, Hotel Research, Itinerary Generation, Budget Estimation, and Recommendation. Each agent contributes structured output to build a realistic, well-paced plan.',
  },
  {
    q: 'Are flight prices and hotel room availability real?',
    a: 'TripMate AI follows a strict zero-fabrication policy. Flight schedules come from AviationStack when configured (standard endpoints do not include live ticket fares), and hotels are gathered via Tavily web search and clearly marked to verify live booking availability.',
  },
  {
    q: 'Can I modify my plan after it is generated?',
    a: 'Yes! Every generated trip is saved under a unique thread ID using LangGraph checkpointing (PostgreSQL when configured, or in-memory fallback locally). Open the AI Chat tab to ask follow-up questions like swapping days, cutting costs, or finding vegetarian restaurants.',
  },
  {
    q: 'Do I need to enter all API keys to try TripMate AI?',
    a: 'No. Even without keys, you can explore the full UI, test natural-language parsing, run deterministic budget calculations, and view structured template plans. Adding GROQ_API_KEY, TAVILY_API_KEY, and AVIATIONSTACK_API_KEY in `.env` unlocks live AI and web research.',
  },
  {
    q: 'Can I save or share my travel itinerary?',
    a: 'Yes. Generated trips are automatically saved in your browser history drawer, and you can export any itinerary as a clean Markdown file or print/save it as a PDF with one click.',
  },
]
