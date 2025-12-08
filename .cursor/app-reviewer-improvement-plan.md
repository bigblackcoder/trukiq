# App Reviewer Agent Improvement Plan

**Created:** 2025-01-27  
**Status:** Planning Phase  
**Goal:** Enhance the app-reviewer agent based on successful review execution and identified gaps

---

## Current State Analysis

### What Works Well ✅

1. **Comprehensive Review Output**: The review produced excellent outputs:
   - Detailed report with scoring (7.2/10)
   - Action plan with agent assignments
   - Quick reference guide
   - 19 issues identified across P0/P1/P2 priorities

2. **Agent Persona**: Alex's persona is well-defined:
   - Clear role as Product Quality Analyst
   - Direct communication style
   - Strong principles around UX and quality

3. **Critical Actions**: Well-defined actions covering:
   - App structure analysis
   - UX evaluation
   - Code quality review
   - User flow testing

### Current Limitations ⚠️

1. **Workflow Mismatch**: Uses `document-project` workflow which is designed for:
   - Brownfield project documentation
   - Architecture documentation
   - Not optimized for app review/quality assessment

2. **No Dedicated Review Workflow**: 
   - Review process seems manual/ad-hoc
   - No structured review methodology
   - No standardized output templates

3. **Limited Review Types**: 
   - Only one main trigger (`review-app`)
   - No specialized review types (UX-only, performance-only, etc.)

4. **No Automatic Action Plan Generation**:
   - Action plan was created separately
   - No automatic agent assignment logic
   - No integration with other agents' workflows

5. **Scoring Methodology**: 
   - Scoring exists but methodology not documented
   - No standardized scoring rubric
   - No comparison against benchmarks

---

## Proposed Improvements

### 1. Create Dedicated App Review Workflow

**Goal**: Replace `document-project` with a specialized `app-review` workflow

**Structure**:
```
bmad/workflows/app-review/
├── workflow.yaml
├── instructions.md
├── checklist.md
├── templates/
│   ├── review-report-template.md
│   ├── action-plan-template.md
│   └── quick-reference-template.md
└── scoring/
    ├── scoring-rubric.md
    └── benchmark-comparison.md
```

**Key Features**:
- Structured review phases (Structure → UX → Technical → Purpose)
- Automatic issue detection and prioritization
- Scoring with clear methodology
- Action plan generation with agent assignments
- Integration with other agent workflows

### 2. Enhance Agent Menu with Specialized Review Types

**New Triggers**:
- `review-app` - Full comprehensive review (existing, improved)
- `review-ux` - UX-focused review only
- `review-performance` - Performance and technical quality only
- `review-accessibility` - Accessibility and inclusivity review
- `review-mobile` - Mobile experience review
- `quick-score` - Quick quality score (existing, enhanced)
- `compare-benchmarks` - Compare against industry standards

### 3. Improve Scoring Methodology

**Add**:
- Standardized scoring rubric (0-10 scale with criteria)
- Industry benchmark comparison
- Score breakdown by category
- Trend tracking (if multiple reviews)
- Target score setting

### 4. Automatic Action Plan Generation

**Features**:
- Automatic issue prioritization (P0/P1/P2)
- Agent assignment logic based on issue type
- Time estimation
- Integration with DEV/UX/Architect workflows
- Progress tracking

### 5. Enhanced Output Templates

**Templates**:
- **Review Report**: Comprehensive analysis with scores
- **Action Plan**: Prioritized issues with agent assignments
- **Quick Reference**: One-page summary
- **Executive Summary**: For stakeholders
- **Technical Deep Dive**: For developers

### 6. Integration with Other Agents

**Workflow Integration**:
- Auto-create DEV stories for P0 issues
- Auto-create UX design tasks for UX issues
- Auto-create architecture tasks for architectural issues
- Link to party-mode for complex issues

---

## Implementation Plan

### Phase 1: Workflow Creation (Priority: High)

1. **Create app-review workflow structure**
   - Create `bmad/workflows/app-review/` directory
   - Create `workflow.yaml` with proper structure
   - Create `instructions.md` with review methodology
   - Create `checklist.md` for validation

2. **Create review templates**
   - Review report template
   - Action plan template
   - Quick reference template

3. **Create scoring system**
   - Scoring rubric document
   - Benchmark comparison data
   - Score calculation logic

**Estimated Time**: 4-6 hours

### Phase 2: Agent Enhancement (Priority: High)

1. **Update agent YAML**
   - Add new menu triggers
   - Enhance critical actions
   - Update persona if needed
   - Add workflow references

2. **Update agent instructions**
   - Review methodology
   - Scoring guidelines
   - Output format requirements

**Estimated Time**: 2-3 hours

### Phase 3: Action Plan Automation (Priority: Medium)

1. **Create action plan generator**
   - Issue prioritization logic
   - Agent assignment rules
   - Time estimation algorithm
   - Template population

2. **Integration points**
   - DEV agent workflow links
   - UX Designer workflow links
   - Architect workflow links

**Estimated Time**: 3-4 hours

### Phase 4: Testing & Refinement (Priority: Medium)

1. **Test with real app**
   - Run improved review on TrukIQ
   - Compare outputs with previous review
   - Validate scoring accuracy
   - Test action plan generation

2. **Refine based on results**
   - Adjust scoring methodology
   - Improve templates
   - Enhance agent assignments

**Estimated Time**: 2-3 hours

---

## Success Criteria

### Workflow
- ✅ Produces structured review report matching template
- ✅ Generates actionable action plan automatically
- ✅ Assigns issues to correct agents
- ✅ Provides accurate time estimates
- ✅ Scores are consistent and justified

### Agent
- ✅ All menu triggers work correctly
- ✅ Review outputs are comprehensive
- ✅ Integration with other agents works
- ✅ User experience is smooth

### Output Quality
- ✅ Review reports are detailed and actionable
- ✅ Action plans are prioritized correctly
- ✅ Quick references are useful
- ✅ Scores are meaningful and comparable

---

## Next Steps

1. **Review this plan** with user
2. **Start Phase 1**: Create workflow structure
3. **Test workflow** with TrukIQ app
4. **Iterate** based on results
5. **Document** improvements

---

## Questions for User

1. Should we create a completely new workflow or enhance the existing `document-project` workflow?
2. What review types are most important? (UX, Performance, Accessibility, etc.)
3. Should scoring be standardized across all reviews or customizable per project?
4. How should action plans integrate with existing BMAD workflows?
5. Should reviews be stored/historical for trend tracking?

