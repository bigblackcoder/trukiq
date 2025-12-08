# BMAD-METHOD Quick Start Guide

## ✅ Core Activation Complete!

The BMAD-METHOD core has been activated. You can now use all agents!

## 🚀 Getting Started

### Step 1: Initialize Your Project

**In Cursor:**

1. **Open the Analyst agent file:**
   - Navigate to: `bmad/agents/analyst.agent.yaml`
   - Open it in Cursor

2. **Start a new chat** with the Analyst agent (Mary 📊)

3. **Run workflow-init:**
   - Type: `*workflow-init` or
   - Say: "Run workflow-init" or
   - Say: "Initialize the workflow"

The workflow-init will:
- Scan for existing project work
- Help you choose a planning track (Quick Flow, BMad Method, or Enterprise)
- Create your `bmm-workflow-status.yaml` tracking file
- Guide you through the next steps

### Step 2: Follow the Workflow

After workflow-init completes, you'll be guided through:

1. **Phase 1 (Optional):** Analysis - Brainstorming, Research, Product Brief
2. **Phase 2 (Required):** Planning - Create PRD or tech-spec
3. **Phase 3 (Track-dependent):** Solutioning - Architecture design
4. **Phase 4 (Required):** Implementation - Build your software

## 📋 Available Agents

All agents are ready to use in `bmad/agents/`:

### Core Development Agents
- **Analyst** (Mary 📊) - Analysis and requirements
- **PM** (John 📋) - Product management and PRD creation
- **Architect** (Winston 🏗️) - System architecture design
- **SM** - Scrum Master for sprint planning
- **DEV** (Amelia 💻) - Developer for implementation
- **Infrastructure-Dev** (Terra 🏗️) - Infrastructure as Code, DevOps, and cloud deployment
- **TEA** - Test Architect
- **UX Designer** (Sally 🎨) - User experience design
- **Tech Writer** - Documentation

### Analysis & Quality Agents
- **App Reviewer** (Alex 🔍) - Comprehensive app analysis, UX evaluation, and quality scoring
- **Research Specialist** (Sage 📚) - Deep research with Perplexity and multi-source synthesis

### Special Agents (Available via Analyst menu)
- **Carson** 🧠 - Elite Brainstorming Specialist (`*brainstorm`)
- **Dr. Quinn** 🔬 - Master Problem Solver (`*solve`)
- **Maya** 🎨 - Design Thinking Maestro (`*design`)
- **Victor** ⚡ - Disruptive Innovation Oracle (`*innovate`)
- **Sophia** 📖 - Master Storyteller (`*story`)
- **Barry** 🚀 - Quick Flow Solo Dev (`*quick-dev`)
- **BMad Master** 🧙 - System orchestrator
- **BMad Builder** 🧙 - Agent and workflow builder

## 💡 Tips

- **Always use fresh chats** for each workflow to avoid context issues
- **Check status anytime:** Load any agent and ask for "workflow-status"
- **Party Mode:** Use `*party-mode` to collaborate with multiple agents
- **Special Agents:** Access creative workflows directly from Analyst menu:
  - `*brainstorm` - Creative ideation sessions
  - `*solve` - Systematic problem-solving
  - `*design` - Human-centered design process
  - `*innovate` - Business model innovation
  - `*story` - Narrative crafting
  - `*quick-dev` - Rapid feature development

## 📁 Configuration Files

Your configuration is set up at:
- Core config: `bmad/core/config.yaml`
- BMM config: `bmad/bmm/config.yaml`
- CIS config: `bmad/cis/config.yaml`

You can edit these to customize:
- `user_name` - Your name
- `communication_language` - Language preference
- `output_folder` - Where documents are saved

## 🏗️ Infrastructure Development

For infrastructure and DevOps work, use the **Infrastructure-Dev agent (Terra)**:
- Open: `bmad/agents/infrastructure-dev.agent.yaml`
- Specializes in: Infrastructure as Code, DevOps pipelines, cloud deployment
- Works with: Architect (design) and DEV (implementation) agents

## 🔍 App Analysis & Review

For comprehensive app analysis and quality scoring, use the **App Reviewer agent (Alex)**:
- Open: `bmad/agents/app-reviewer.agent.yaml`
- Capabilities:
  - Analyze app structure, flow, and user experience
  - Evaluate against intended purpose
  - Provide quality scores (UX, Structure, Purpose Alignment, Technical Quality)
  - Give actionable feedback with specific examples
- Commands: `*review-app`, `*score-app`, `*analyze-user-flow`

## 📚 Deep Research

For research using Perplexity and comprehensive information gathering, use the **Research Specialist agent (Sage)**:
- Open: `bmad/agents/research-agent.agent.yaml`
- Capabilities:
  - Perplexity-powered real-time research with citations
  - Multi-source synthesis and fact-checking
  - Market, technical, and competitive research
  - Comprehensive research reports
- Commands: `*deep-research`, `*perplexity-search`, `*synthesize-research`, `*fact-check`

---

**Ready to start?** Open `bmad/agents/analyst.agent.yaml` and run `*workflow-init`!

