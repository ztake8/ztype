'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';

interface SecureViewerProps {
    documentId: string;
    userEmail: string;
    userIp: string;
    filename?: string;
}

export default function SecureViewer({ documentId, userEmail, userIp, filename }: SecureViewerProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [pdfDoc, setPdfDoc] = useState<any | null>(null);
    const [pageNum, setPageNum] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [scale, setScale] = useState(1.5);
    const [watermarkPosition, setWatermarkPosition] = useState({ x: 50, y: 50, rotation: -45 });
    const [pdfjsLib, setPdfjsLib] = useState<any>(null);

    // Determine file type
    const fileExt = filename?.split('.').pop()?.toLowerCase();
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(fileExt || '');
    const isPdf = fileExt === 'pdf';
    const isOffice = ['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'].includes(fileExt || '');
    const isText = ['txt', 'csv', 'json', 'xml'].includes(fileExt || '');
    const is3D = ['glb', 'gltf', 'obj', 'fbx'].includes(fileExt || '');

    // Load PDF.js dynamically
    useEffect(() => {
        if (isPdf && !pdfjsLib) {
            import('pdfjs-dist').then((module) => {
                module.GlobalWorkerOptions.workerSrc = `/pdf.worker.min.js`;
                setPdfjsLib(module);
                console.log('[SecureViewer] PDF.js loaded successfully');
            }).catch(err => {
                console.error('[SecureViewer] Failed to load PDF.js:', err);
                setError('Failed to load PDF viewer');
                setLoading(false);
            });
        }
    }, [isPdf]);

    // Anti-theft: Block shortcuts and context menu
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
                e.preventDefault();
                alert('Printing is disabled for security reasons.');
            }
            if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
                e.preventDefault();
                alert('Saving is disabled.');
            }
            if (e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'I')) {
                e.preventDefault();
                alert('Developer tools are disabled.');
            }
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'S' || e.key === 's' || ['3', '4', '5'].includes(e.key))) {
                e.preventDefault();
                alert('Screenshots are disabled.');
            }
        };

        const handleContextMenu = (e: MouseEvent) => {
            e.preventDefault();
            alert('Right-click is disabled.');
        };

        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('contextmenu', handleContextMenu);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('contextmenu', handleContextMenu);
        };
    }, []);

    // Blur content when window loses focus
    useEffect(() => {
        const handleBlur = () => {
            if (containerRef.current) {
                containerRef.current.style.filter = 'blur(10px)';
            }
        };
        const handleFocus = () => {
            if (containerRef.current) {
                containerRef.current.style.filter = 'none';
            }
        };

        window.addEventListener('blur', handleBlur);
        window.addEventListener('focus', handleFocus);

        return () => {
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('focus', handleFocus);
        };
    }, []);

    // Animate watermark position
    useEffect(() => {
        const interval = setInterval(() => {
            setWatermarkPosition({
                x: 30 + Math.random() * 40,
                y: 30 + Math.random() * 40,
                rotation: -60 + Math.random() * 30,
            });
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    // Load PDF
    useEffect(() => {
        if (isPdf && pdfjsLib && documentId) {
            loadPdf();
        } else if (!isPdf && !isImage) {
            // For non-PDF/image files, just mark as loaded
            setLoading(false);
        }
    }, [isPdf, pdfjsLib, documentId]);

    const loadPdf = async () => {
        if (!pdfjsLib) {
            console.log('[SecureViewer] PDF.js not loaded yet, waiting...');
            return;
        }

        try {
            setLoading(true);
            const url = `/api/document/${documentId}/stream`;

            console.log('[SecureViewer] Loading PDF from:', url);
            const loadingTask = pdfjsLib.getDocument({
                url,
                withCredentials: true,
            });

            const pdf = await loadingTask.promise;
            setPdfDoc(pdf);
            setLoading(false);
            console.log('[SecureViewer] PDF loaded, pages:', pdf.numPages);
        } catch (err: any) {
            console.error('[SecureViewer] PDF load error:', err);
            setError(err.message || 'Failed to load PDF');
            setLoading(false);
        }
    };

    // Render PDF page
    useEffect(() => {
        if (pdfDoc && canvasRef.current) {
            renderPage(pageNum);
        }
    }, [pdfDoc, pageNum, scale]);

    const renderPage = async (num: number) => {
        if (!pdfDoc || !canvasRef.current) return;

        try {
            const page = await pdfDoc.getPage(num);
            const viewport = page.getViewport({ scale });
            const canvas = canvasRef.current;
            const context = canvas.getContext('2d');

            if (!context) return;

            canvas.height = viewport.height;
            canvas.width = viewport.width;

            const renderContext = {
                canvasContext: context,
                viewport: viewport,
            };

            await page.render(renderContext).promise;
        } catch (err) {
            console.error('[SecureViewer] Page render error:', err);
        }
    };

    const changePage = (offset: number) => {
        const newPage = pageNum + offset;
        if (newPage >= 1 && pdfDoc && newPage <= pdfDoc.numPages) {
            setPageNum(newPage);
        }
    };

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white">
                <AlertTriangle className="w-16 h-16 text-red-500 mb-4" />
                <h2 className="text-xl font-bold">Access Denied</h2>
                <p className="text-gray-400 mt-2">{error}</p>
            </div>
        );
    }

    return (
        <div
            ref={containerRef}
            className="relative flex flex-col items-center min-h-screen bg-gray-900 select-none overflow-hidden"
            onContextMenu={(e) => e.preventDefault()}
        >
            {/* Controls */}
            <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-2 bg-gray-800/90 backdrop-blur text-white shadow-md">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => window.location.href = '/'}
                        className="p-2 rounded hover:bg-gray-700 transition-colors"
                        title="Back to Chat"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="text-sm font-mono text-gray-400">
                        SecureView • {filename || 'Document'}
                    </div>
                </div>
                {isPdf && pdfDoc && (
                    <div className="flex items-center space-x-4">
                        <button
                            onClick={() => changePage(-1)}
                            disabled={pageNum <= 1}
                            className="p-2 rounded hover:bg-gray-700 disabled:opacity-50"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <span className="text-sm">
                            Page {pageNum} of {pdfDoc.numPages}
                        </span>
                        <button
                            onClick={() => changePage(1)}
                            disabled={pageNum >= pdfDoc.numPages}
                            className="p-2 rounded hover:bg-gray-700 disabled:opacity-50"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                )}
                <div className="flex items-center space-x-2">
                    <button onClick={() => setScale(s => Math.max(0.5, s - 0.2))} className="px-2 py-1 bg-gray-700 rounded">-</button>
                    <span className="text-xs">{Math.round(scale * 100)}%</span>
                    <button onClick={() => setScale(s => Math.min(3, s + 0.2))} className="px-2 py-1 bg-gray-700 rounded">+</button>
                </div>
            </div>

            {/* Main Content */}
            <div className="mt-16 mb-8 relative shadow-2xl">
                {loading && (
                    <div className="flex items-center justify-center w-[600px] h-[800px] bg-gray-800">
                        <Loader2 className="w-10 h-10 text-white animate-spin" />
                    </div>
                )}

                {/* PDF Viewer */}
                {isPdf && !loading && (
                    <canvas
                        ref={canvasRef}
                        className="block bg-white"
                    />
                )}

                {/* Image Viewer */}
                {isImage && (
                    <img
                        src={`/api/document/${documentId}/stream`}
                        alt="Secure Document"
                        className="block bg-white max-w-full h-auto"
                        style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}
                        onContextMenu={(e) => e.preventDefault()}
                        draggable={false}
                        onLoad={() => setLoading(false)}
                    />
                )}

                {/* Office Documents (Google Docs Viewer) */}
                {isOffice && (
                    <div className="w-[800px] h-[1000px] bg-white relative">
                        {typeof window !== 'undefined' && window.location.hostname === 'localhost' ? (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800 text-white p-8 text-center">
                                <AlertTriangle className="w-16 h-16 text-yellow-500 mb-4" />
                                <h3 className="text-xl font-bold mb-2">Localhost Detected</h3>
                                <p className="text-gray-400 max-w-md">
                                    Google Docs Viewer cannot preview files served from localhost.
                                    Please deploy the app to view Office documents securely.
                                </p>
                            </div>
                        ) : (
                            <iframe
                                ref={iframeRef}
                                src={`https://docs.google.com/gview?url=${encodeURIComponent(window.location.origin + `/api/document/${documentId}/stream`)}&embedded=true`}
                                className="w-full h-full"
                                onLoad={() => setLoading(false)}
                                sandbox="allow-same-origin allow-scripts"
                            />
                        )}
                    </div>
                )}

                {/* Text/CSV Viewer */}
                {isText && (
                    <iframe
                        src={`/api/document/${documentId}/stream`}
                        className="w-[800px] h-[1000px] bg-white text-black p-4"
                        onLoad={() => setLoading(false)}
                        sandbox="allow-same-origin"
                    />
                )}

                {/* 3D Model Viewer */}
                {is3D && (
                    <div className="w-[800px] h-[800px] bg-gray-800 flex flex-col items-center justify-center text-white">
                        <p>3D model preview coming soon</p>
                        <p className="text-sm text-gray-400 mt-2">File: {filename}</p>
                    </div>
                )}

                {/* Fallback for unsupported formats */}
                {!isPdf && !isImage && !isOffice && !isText && !is3D && !loading && (
                    <div className="flex flex-col items-center justify-center w-[600px] h-[800px] bg-gray-800 text-white p-8">
                        <AlertTriangle className="w-16 h-16 text-yellow-500 mb-4" />
                        <p className="text-lg mb-2">Preview not available</p>
                        <p className="text-sm text-gray-400">File type: {fileExt}</p>
                        <p className="text-xs text-gray-500 mt-4">Supported: PDF, Images, Office docs, Text files</p>
                    </div>
                )}

                {/* Dynamic Watermark Overlay */}
                {!loading && (
                    <div
                        className="absolute inset-0 pointer-events-none z-10 overflow-hidden"
                        style={{ mixBlendMode: 'multiply' }}
                    >
                        <div
                            className="absolute text-gray-500/30 font-bold text-2xl whitespace-nowrap transform select-none"
                            style={{
                                left: `${watermarkPosition.x}%`,
                                top: `${watermarkPosition.y}%`,
                                transform: `translate(-50%, -50%) rotate(${watermarkPosition.rotation}deg)`,
                            }}
                        >
                            <p>{userEmail}</p>
                            <p className="text-sm">{userIp}</p>
                            <p className="text-xs">{new Date().toLocaleString()}</p>
                            <p className="text-xs mt-1">Protected by ZTYPE</p>
                        </div>

                        {/* Grid of faint watermarks */}
                        <div className="absolute inset-0 grid grid-cols-3 grid-rows-4 opacity-5 pointer-events-none">
                            {Array.from({ length: 12 }).map((_, i) => (
                                <div key={i} className="flex items-center justify-center transform -rotate-45">
                                    <span className="text-xl font-black">CONFIDENTIAL</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Invisible Overlay to block interactions */}
                <div className="absolute inset-0 z-20 bg-transparent" onContextMenu={(e) => e.preventDefault()} />
            </div>
        </div>
    );
}
