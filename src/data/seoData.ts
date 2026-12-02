export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface SoftwareAppMeta {
  name: string;
  description: string;
  featureList?: string[];
}

export interface PageSEO {
  title: string;
  description: string;
  canonicalPath: string;
  keywords: string[];
  ogImage: string;
  ogImageAlt: string;
  isHomePage?: boolean;
  softwareApp?: SoftwareAppMeta;
  breadcrumbItems?: BreadcrumbItem[];
}

export const seoData: Record<string, PageSEO> = {
  home: {
    title: 'Image Resizer Online - Free Photo Resizer & Compressor',
    description: 'Resize, compress, and convert images online for free. Exact 20KB, 50KB, 100KB presets, bulk resizing, and Instagram tools with 100% browser privacy.',
    canonicalPath: '/',
    keywords: [
      'image resizer online',
      'free photo resizer',
      'compress image online',
      'resize image in kb',
      'exact kb image compressor',
      'bulk image resizer',
      'instagram photo resizer',
      'browser image resizer',
      'secure image resizer'
    ],
    ogImage: '/og/og-home.png',
    ogImageAlt: 'Image Resizer Online - Free Photo Resizer and Exact KB Compressor',
    isHomePage: true,
    softwareApp: {
      name: 'Image Resizer Online',
      description: 'Free client-side image resizing, compression, and format conversion web utility with exact kilobyte controls and zero server uploads.',
      featureList: [
        'Client-side image resizing and compression',
        'Custom width and height adjustments with aspect ratio lock',
        'Exact 20KB, 50KB, and 100KB target size compression',
        'Bulk batch image resizing with ZIP download',
        'Instagram presets (Square 1:1, Portrait 4:5, Story 9:16)',
        'Zero server uploads with 100% browser-based privacy'
      ]
    }
  },

  resize20kb: {
    title: 'Resize Image to 20KB Online - Free Photo Compressor',
    description: 'Compress images strictly under 20KB online for free. Perfect for government exam portals (UPSC, SSC, NEET), job forms, and candidate signatures.',
    canonicalPath: '/resize-image-to-20kb/',
    keywords: [
      'resize image to 20kb online',
      'compress jpg to 20kb',
      'reduce photo size to 20kb',
      'image compressor to 20kb',
      'make image under 20kb',
      'compress png to 20kb',
      'resize jpeg to 20kb online',
      'signature resize to 20kb'
    ],
    ogImage: '/og/og-20kb.png',
    ogImageAlt: 'Resize Image to 20KB Online - Free Photo and Signature Compressor',
    breadcrumbItems: [
      { name: 'Home', url: '/' },
      { name: 'Resize Image to 20KB', url: '/resize-image-to-20kb/' }
    ],
    softwareApp: {
      name: 'Exact 20KB Image Compressor',
      description: 'Online photo and signature compression utility designed to guarantee file sizes strictly under 20KB for recruitment and exam portals.',
      featureList: [
        'Strict 20KB kilobyte ceiling constraint',
        'Iterative binary search quality quantization',
        'Stepped downsampling for passport photos and signatures',
        'Zero server uploads with 100% on-device processing'
      ]
    }
  },

  resize50kb: {
    title: 'Resize Image to 50KB Online - Passport Photo Compressor',
    description: 'Compress photos to 50KB online for free. Ideal for passport photos, visa application portals (US DS-160, Schengen), and resumes with zero blur.',
    canonicalPath: '/resize-image-to-50kb/',
    keywords: [
      'resize image to 50kb online',
      'compress jpg to 50kb',
      'reduce photo size to 50kb',
      'image compressor 50kb free',
      'resize passport photo to 50kb',
      'make image under 50kb',
      'reduce jpeg file size to 50kb',
      'visa photo 50kb compressor'
    ],
    ogImage: '/og/og-50kb.png',
    ogImageAlt: 'Resize Image to 50KB Online - Passport and Visa Photo Compressor',
    breadcrumbItems: [
      { name: 'Home', url: '/' },
      { name: 'Resize Image to 50KB', url: '/resize-image-to-50kb/' }
    ],
    softwareApp: {
      name: 'Exact 50KB Photo Compressor',
      description: 'Client-side photo optimizer calibrated for international passport and consular visa portals with strict 50KB file size limits.',
      featureList: [
        'Strict 50KB file weight guarantee',
        'Biometric facial contour and skin tone protection',
        'US 2x2 inch and Schengen 35x45mm dimension presets',
        '100% private in-browser execution'
      ]
    }
  },

  resize100kb: {
    title: 'Resize Image to 100KB Online - Free Image Optimizer',
    description: 'Compress images to 100KB online for free. Improve Google Core Web Vitals, accelerate Shopify store load speed, and optimize web hero banners.',
    canonicalPath: '/resize-image-to-100kb/',
    keywords: [
      'resize image to 100kb online',
      'compress image to 100kb',
      'reduce jpg to 100kb online',
      'resize photo under 100kb',
      'image compressor to 100kb',
      'make jpeg 100kb online',
      'web image compressor 100kb',
      'core web vitals image optimizer'
    ],
    ogImage: '/og/og-100kb.png',
    ogImageAlt: 'Resize Image to 100KB Online - Free Web Image Optimizer',
    breadcrumbItems: [
      { name: 'Home', url: '/' },
      { name: 'Resize Image to 100KB', url: '/resize-image-to-100kb/' }
    ],
    softwareApp: {
      name: 'Exact 100KB Web Image Optimizer',
      description: 'High-speed image compressor designed to optimize website hero banners and e-commerce catalogs under 100KB for Core Web Vitals.',
      featureList: [
        'Strict 100KB TCP initial congestion window optimization',
        'WebP and JPEG high-fidelity encoding',
        'Sharpening for typography and logo overlays',
        'Zero cloud latency'
      ]
    }
  },

  bulk: {
    title: 'Bulk Image Resizer Online - Batch Resize & ZIP Download',
    description: 'Batch resize dozens of photos at once online for free. Set uniform dimensions, convert to WebP or JPG, and download all files in a single ZIP.',
    canonicalPath: '/bulk-image-resizer/',
    keywords: [
      'bulk image resizer online',
      'batch resize multiple images online',
      'resize multiple jpg images at once',
      'bulk photo resizer free',
      'resize multiple images to same dimensions',
      'batch image compressor online',
      'bulk photo resize zip download'
    ],
    ogImage: '/og/og-bulk.png',
    ogImageAlt: 'Bulk Image Resizer Online - Batch Resize Multiple Images',
    breadcrumbItems: [
      { name: 'Home', url: '/' },
      { name: 'Bulk Image Resizer', url: '/bulk-image-resizer/' }
    ],
    softwareApp: {
      name: 'Bulk Image Resizer Online',
      description: 'Multi-image batch processing utility with concurrency queue, uniform aspect ratio locking, and client-side JSZip packaging.',
      featureList: [
        'Concurrent batch processing of up to 50 images',
        'Client-side in-memory JSZip archive compilation',
        'Uniform pixel dimensions with aspect ratio lock',
        'Zero cloud uploads'
      ]
    }
  },

  instagram: {
    title: 'Resize Image for Instagram Online - No Crop Fit Tool',
    description: 'Resize photos for Instagram without cropping. Export to official 1080px Square (1:1), Portrait (4:5), and Story (9:16) dimensions with no blur.',
    canonicalPath: '/instagram-image-resizer/',
    keywords: [
      'resize image for instagram',
      'instagram post image resizer',
      'instagram post image resizer online',
      'resize photo for instagram without cropping',
      'instagram story image resizer',
      'instagram portrait size converter',
      'instagram square image resizer',
      'resize image to instagram dimensions'
    ],
    ogImage: '/og/og-instagram.png',
    ogImageAlt: 'Resize Image for Instagram Online - Square, Portrait and Story Presets',
    breadcrumbItems: [
      { name: 'Home', url: '/' },
      { name: 'Instagram Image Resizer', url: '/instagram-image-resizer/' }
    ],
    softwareApp: {
      name: 'Instagram Image Resizer',
      description: 'Social media image formatter that scales photos to official 1080px Instagram standards with letterbox padding to avoid recompression blur.',
      featureList: [
        'Official 1080px Instagram dimension presets (1:1, 4:5, 9:16, 1.91:1)',
        'Contain (no-crop letterbox) and Cover (crop) fit modes',
        'sRGB color space calibration',
        'Zero watermarks and 100% free forever'
      ]
    }
  },

  about: {
    title: 'About Us - Image Resizer Online',
    description: 'Learn about Image Resizer Online, our mission for private browser-side media utilities, zero server uploads, and our HTML5 Canvas architecture.',
    canonicalPath: '/about/',
    keywords: [
      'about image resizer online',
      'private image resizer',
      'client side image processing',
      'html5 canvas image resizer'
    ],
    ogImage: '/og/og-default.png',
    ogImageAlt: 'About Image Resizer Online',
    breadcrumbItems: [
      { name: 'Home', url: '/' },
      { name: 'About Us', url: '/about/' }
    ]
  },

  contact: {
    title: 'Contact Us - Image Resizer Online',
    description: 'Have questions or feedback? Contact the Image Resizer Online team for technical support, feature suggestions, or business inquiries.',
    canonicalPath: '/contact/',
    keywords: [
      'contact image resizer online',
      'image resizer support',
      'feedback image resizer'
    ],
    ogImage: '/og/og-default.png',
    ogImageAlt: 'Contact Image Resizer Online',
    breadcrumbItems: [
      { name: 'Home', url: '/' },
      { name: 'Contact Us', url: '/contact/' }
    ]
  },

  privacy: {
    title: 'Privacy Policy - Image Resizer Online',
    description: 'Read our privacy policy. Image Resizer Online processes all images locally inside your browser with 100% privacy and zero server storage.',
    canonicalPath: '/privacy-policy/',
    keywords: [
      'image resizer privacy policy',
      'zero upload privacy',
      'client side privacy'
    ],
    ogImage: '/og/og-default.png',
    ogImageAlt: 'Privacy Policy - Image Resizer Online',
    breadcrumbItems: [
      { name: 'Home', url: '/' },
      { name: 'Privacy Policy', url: '/privacy-policy/' }
    ]
  },

  terms: {
    title: 'Terms and Conditions - Image Resizer Online',
    description: 'Review the terms and conditions for using Image Resizer Online. Free, browser-based image resizing and compression with no hidden fees.',
    canonicalPath: '/terms/',
    keywords: [
      'image resizer terms',
      'terms of service image resizer',
      'image resizer user agreement'
    ],
    ogImage: '/og/og-default.png',
    ogImageAlt: 'Terms and Conditions - Image Resizer Online',
    breadcrumbItems: [
      { name: 'Home', url: '/' },
      { name: 'Terms and Conditions', url: '/terms/' }
    ]
  }
};
