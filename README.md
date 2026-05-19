# 🏗️ AutoArchitect AI

## 📖 Overview

AutoArchitect AI is a powerful VS Code extension that transforms your codebase into an intelligent, analyzable repository. It combines local LLM capabilities with advanced code parsing to provide deep insights into your project's architecture, code quality, and structure.

### ✨ Key Features

- **🔍 Intelligent Repository Indexing** - Scans and parses your entire codebase
- **📊 Visual Analytics Dashboard** - Interactive charts and graphs of your project
- **🤖 AI-Powered Analysis** - Local LLM integration for intelligent insights
- **📁 Smart Folder Navigation** - Tree view with complexity visualization
- **🔎 Advanced Search** - Fuzzy search with file type and complexity filters
- **📈 Code Quality Metrics** - Complexity scoring, bug detection, quality analysis
- **📄 Multi-Format Export** - PDF, Markdown, and JSON reports
- **💬 Interactive Chat** - Ask questions about your codebase

## 🚀 Quick Start

### Prerequisites

- **VS Code** version 1.85.0 or higher
- **Node.js** 18.x or higher
- **Ollama** (for AI features) - [Download here](https://ollama.com/)

### Installation

#### From VS Code Marketplace (Coming Soon)
bash
ext install autoarchitect-ai
From Source
bash
# Clone the repository
git clone https://github.com/yourusername/autoarchitect-ai.git

# Navigate to project directory
cd autoarchitect-ai

# Install dependencies
npm install

# Compile the extension
npm run compile

# Press F5 to launch Extension Development Host


# Install Ollama from https://ollama.com

# Pull a model (recommended for code)
ollama pull qwen2.5-coder:7b

# Or use smaller model for faster response
ollama pull tinyllama

# Start Ollama service
ollama serve



1. Index Your Repository

Press Ctrl+Shift+P and run:  AutoArchitect AI: Index Repository

2. Open the Dashboard

Press Ctrl+Shift+P and run:  AutoArchitect AI: Show Enhanced Dashboard

The dashboard provides:

Statistics Cards - Total files, quality score, complexity, bug risk

File Type Charts - Visual distribution of file types

Folder Tree - Navigate your project structure

Complexity Heatmap - Color-coded file complexity

Quality Dashboard - Functions, classes, LOC, comment ratio

Explore Files
Complexity badges show at a glance (🟢 Low, 🟡 Medium, 🔴 High)

3. AI Chat

AutoArchitect AI: Open Intelligent Chat

"What APIs are defined in this project?"

"Show me all service classes"

"Analyze code quality and suggest improvements"

"Generate tests for auth.py"

📊 Supported File Types
Language	Extensions
TypeScript	.ts, .tsx
JavaScript	.js, .jsx
Python	.py
Java	.java
Go	.go
Rust	.rs
PHP	.php
C/C++	.c, .cpp, .h, .hpp
C#	.cs
Web	.html, .css, .scss
Config	.json, .yml, .yaml, .xml
