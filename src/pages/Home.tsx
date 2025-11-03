import { Link } from "react-router-dom";
import { 
  Scissors, 
  Merge, 
  Image, 
  FileImage,
  Minimize2, 
  FileText,
  ArrowRight,
  CheckCircle2,
  Search
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const Home = () => {
  const tools = [
    {
      id: "splitter",
      icon: Scissors,
      title: "PDF Splitter",
      description: "Split multi-page layouts into individual PDFs with customizable grid patterns",
      functions: [
        "Choose grid layout (1x2, 2x2, 3x3, etc.)",
        "Preview before splitting",
        "Download all pages at once",
        "Support for any PDF size"
      ],
      color: "bg-blue-50",
      iconColor: "text-blue-600",
      link: "/splitter",
      available: true
    },
    {
      id: "merger",
      icon: Merge,
      title: "PDF Merger",
      description: "Combine multiple PDF files into one document with drag-and-drop reordering",
      functions: [
        "Upload multiple PDFs at once",
        "Reorder files before merging",
        "Preview each PDF before merge",
        "Remove unwanted files easily"
      ],
      color: "bg-purple-50",
      iconColor: "text-purple-600",
      link: "/merger",
      available: true
    },
    {
      id: "pdf-to-images",
      icon: Image,
      title: "PDF to Images",
      description: "Convert PDF pages to high-quality JPG or PNG images with custom settings",
      functions: [
        "Choose PNG or JPEG format",
        "Adjust quality (50-100%)",
        "Scale resolution (1x-4x)",
        "Download individual or all images"
      ],
      color: "bg-green-50",
      iconColor: "text-green-600",
      link: "/pdf-to-images",
      available: true
    },
    {
      id: "image-to-pdf",
      icon: FileImage,
      title: "Image to PDF",
      description: "Convert multiple images to PDF with custom page sizes and margins",
      functions: [
        "Support PNG, JPEG, WEBP, GIF, BMP",
        "Reorder images before conversion",
        "Choose page size (A4, Letter, Fit)",
        "Customize margins and quality"
      ],
      color: "bg-orange-50",
      iconColor: "text-orange-600",
      link: "/image-to-pdf",
      available: true
    },
    {
      id: "compressor",
      icon: Minimize2,
      title: "PDF Compressor",
      description: "Reduce PDF file size while maintaining quality with smart compression",
      functions: [
        "Adjust image quality slider",
        "Remove metadata option",
        "See before/after file sizes",
        "View compression ratio"
      ],
      color: "bg-red-50",
      iconColor: "text-red-600",
      link: "/compressor",
      available: true
    },
    {
      id: "extractor",
      icon: FileText,
      title: "Page Extractor",
      description: "Extract specific pages from PDF using flexible range syntax",
      functions: [
        "Use ranges like '1-5, 8, 10-12'",
        "Preview extracted pages",
        "Validate page numbers",
        "Download extracted PDF"
      ],
      color: "bg-indigo-50",
      iconColor: "text-indigo-600",
      link: "/page-extractor",
      available: true
    }
  ];

  const features = [
    "100% Free & Unlimited",
    "No Registration Required",
    "Secure - Files Stay in Browser",
    "Fast Processing",
    "All Devices Supported"
  ];

  const scrollToTools = () => {
    document.getElementById('tools-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar - Exact SMASH Style */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-9 h-9 bg-black rounded-md flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">PDF Paradise</span>
            </Link>

            {/* Center Navigation */}
            <div className="hidden lg:flex items-center gap-8">
              <button onClick={scrollToTools} className="text-gray-900 hover:text-gray-600 font-medium text-[15px] transition-colors">
                Tools
              </button>
              <a href="#features" className="text-gray-600 hover:text-gray-900 font-medium text-[15px] transition-colors">
                Features
              </a>
              <a href="#about" className="text-gray-600 hover:text-gray-900 font-medium text-[15px] transition-colors">
                About
              </a>
              <a href="#contact" className="text-gray-600 hover:text-gray-900 font-medium text-[15px] transition-colors">
                Contact
              </a>
            </div>

            {/* Right Side - Cart Style Button */}
            <div className="flex items-center gap-4">
              <button className="p-2 hover:bg-gray-50 rounded-md transition-colors">
                <Search className="w-5 h-5 text-gray-600" />
              </button>
              <button onClick={scrollToTools} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 rounded-md transition-colors">
                <span className="text-gray-900 font-medium text-[15px]">Get Started</span>
              </button>
            </div>
          </div>
        </div>

        {/* Breadcrumb */}
        <div className="px-6 pb-3 border-l-4 border-black ml-6">
          <div className="flex items-center gap-2 text-sm text-gray-600 pl-4">
            <span className="text-gray-400">/</span>
            <span className="text-gray-900 font-medium">Home</span>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-8">
              <div className="inline-block">
                <span className="px-4 py-2 bg-gray-100 text-gray-900 rounded-full text-sm font-semibold">
                  Your Complete PDF Toolkit
                </span>
              </div>
              
              <h1 className="text-5xl lg:text-7xl font-bold text-gray-900 leading-tight">
                Work <ArrowRight className="inline w-12 h-12 lg:w-16 lg:h-16" /> with PDFs.
              </h1>
              
              <p className="text-xl lg:text-2xl text-gray-600 leading-relaxed">
                Professional PDF tools that work directly in your browser. 
                Split, merge, convert, and compress PDFs instantly.
              </p>

              {/* Feature List */}
              <div className="flex flex-wrap gap-4">
                {features.map((feature, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <span className="text-gray-700 font-medium">{feature}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-4">
                <Button size="lg" className="rounded-full text-lg px-8">
                  Explore Tools
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
                <Button size="lg" variant="outline" className="rounded-full text-lg px-8">
                  Learn More
                </Button>
              </div>
            </div>

            {/* Right Content - Visual Element */}
            <div className="relative">
              <div className="relative bg-gray-50 rounded-3xl p-8 lg:p-12 shadow-2xl">
                <div className="absolute -top-6 -right-6 w-32 h-32 bg-black rounded-full flex items-center justify-center">
                  <span className="text-white text-lg font-bold">Free</span>
                </div>
                
                <div className="space-y-6">
                  <div className="bg-white rounded-2xl p-6 shadow-lg">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                        <Scissors className="w-6 h-6 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <div className="h-3 bg-gray-200 rounded w-32 mb-2"></div>
                        <div className="h-2 bg-gray-100 rounded w-24"></div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-2xl p-6 shadow-lg">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                        <Merge className="w-6 h-6 text-purple-600" />
                      </div>
                      <div className="flex-1">
                        <div className="h-3 bg-gray-200 rounded w-32 mb-2"></div>
                        <div className="h-2 bg-gray-100 rounded w-24"></div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-2xl p-6 shadow-lg">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                        <Image className="w-6 h-6 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <div className="h-3 bg-gray-200 rounded w-32 mb-2"></div>
                        <div className="h-2 bg-gray-100 rounded w-24"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tools Section */}
      <section id="tools-section" className="py-20 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
              Our PDF Tools
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Choose from our collection of professional PDF tools designed to make your work easier
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Card 
                  key={tool.id} 
                  className="group hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 relative overflow-hidden"
                >
                  <Link to={tool.available ? tool.link : "#"} className={!tool.available ? "pointer-events-none" : ""}>
                    <div className="p-8 space-y-4">
                      {!tool.available && (
                        <div className="absolute top-4 right-4">
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-bold rounded-full">
                            Coming Soon
                          </span>
                        </div>
                      )}
                      
                      <div className={`w-16 h-16 ${tool.color} rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                        <Icon className={`w-8 h-8 ${tool.iconColor}`} />
                      </div>
                      
                      <h3 className="text-2xl font-bold text-gray-900">
                        {tool.title}
                      </h3>
                      
                      <p className="text-gray-600 leading-relaxed">
                        {tool.description}
                      </p>
                      
                      {/* Function List */}
                      {tool.functions && (
                        <ul className="space-y-2 pt-2">
                          {tool.functions.map((func, index) => (
                            <li key={index} className="flex items-start gap-2 text-sm text-gray-700">
                              <CheckCircle2 className={`w-4 h-4 mt-0.5 flex-shrink-0 ${tool.iconColor}`} />
                              <span>{func}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      
                      {tool.available && (
                        <div className="flex items-center gap-2 text-black font-semibold pt-2">
                          Try Now
                          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </div>
                      )}
                    </div>
                  </Link>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-black text-white">
        <div className="container mx-auto px-6 text-center">
          <h2 className="text-4xl lg:text-5xl font-bold mb-6">
            Ready to Transform Your PDFs?
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Start using our powerful PDF tools today. No registration, no limits, completely free.
          </p>
          <Button size="lg" variant="secondary" className="rounded-full text-lg px-8">
            Get Started Now
            <ArrowRight className="ml-2 w-5 h-5" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-12">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">PDF Paradise</span>
            </div>
            
            <p className="text-gray-600 text-center">
              All processing happens in your browser. Your files never leave your device.
            </p>
            
            <p className="text-gray-500">
              © 2025 PDF Paradise. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
