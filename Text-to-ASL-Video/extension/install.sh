#!/bin/bash

# ASL Translator Extension Installation Script
# This script helps install the extension in Chrome/Chromium browsers

echo "🤟 ASL Translator Extension Installer"
echo "======================================"
echo ""

# Check if we're in the right directory
if [ ! -f "manifest.json" ]; then
    echo "❌ Error: manifest.json not found!"
    echo "Please run this script from the extension directory."
    exit 1
fi

echo "✅ Extension files found"
echo ""

# Check for required files
required_files=("manifest.json" "background.js" "content_script.js" "popup.html" "popup.js" "popup.css" "content_styles.css")
missing_files=()

for file in "${required_files[@]}"; do
    if [ ! -f "$file" ]; then
        missing_files+=("$file")
    fi
done

if [ ${#missing_files[@]} -ne 0 ]; then
    echo "❌ Missing required files:"
    for file in "${missing_files[@]}"; do
        echo "   - $file"
    done
    echo ""
    echo "Please ensure all required files are present."
    exit 1
fi

echo "✅ All required files present"
echo ""

# Check for icons
icon_files=("icons/icon16.png" "icons/icon32.png" "icons/icon48.png" "icons/icon128.png")
missing_icons=()

for icon in "${icon_files[@]}"; do
    if [ ! -f "$icon" ]; then
        missing_icons+=("$icon")
    fi
done

if [ ${#missing_icons[@]} -ne 0 ]; then
    echo "⚠️  Warning: Missing icon files:"
    for icon in "${missing_icons[@]}"; do
        echo "   - $icon"
    done
    echo ""
    echo "The extension will work without icons, but you should add them for a complete experience."
    echo "See icons/README.md for instructions."
    echo ""
fi

echo "📋 Installation Instructions:"
echo "============================="
echo ""
echo "1. Open Chrome/Chromium browser"
echo "2. Navigate to: chrome://extensions/"
echo "3. Enable 'Developer mode' (toggle in top right)"
echo "4. Click 'Load unpacked'"
echo "5. Select this directory: $(pwd)"
echo "6. Pin the extension to your toolbar"
echo ""
echo "🎉 Installation complete!"
echo ""
echo "💡 Usage:"
echo "   - Select text on any webpage"
echo "   - Click the floating 'Translate to ASL' button"
echo "   - Or click the extension icon for the popup"
echo ""
echo "🔧 Configuration:"
echo "   - Add your API key in the extension popup settings"
echo "   - Update the API endpoint in background.js"
echo ""
echo "📚 For more information, see README.md"
echo ""

# Detect OS and provide specific instructions
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "🍎 macOS detected:"
    echo "   Chrome is typically located at: /Applications/Google Chrome.app"
    echo "   Or use: open -a 'Google Chrome' chrome://extensions/"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "🐧 Linux detected:"
    echo "   Chrome is typically located at: /usr/bin/google-chrome"
    echo "   Or use: google-chrome chrome://extensions/"
elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "cygwin" ]]; then
    echo "🪟 Windows detected:"
    echo "   Chrome is typically located at: C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
    echo "   Or use: start chrome chrome://extensions/"
fi

echo ""
echo "🚀 Ready to translate text to ASL!" 