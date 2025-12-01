/**
 * AI Provider - Groq (FREE tier) / OpenAI (paid fallback)
 * Groq: https://console.groq.com - 30 requests/min free
 * OpenAI: https://platform.openai.com - Paid
 */

const GROQ_BASE = 'https://api.groq.com/openai/v1';
const OPENAI_BASE = 'https://api.openai.com/v1';

export async function generateLoadRecommendation(loadData, config = {}) {
  const { groqKey, openaiKey } = config;

  const prompt = buildLoadRecommendationPrompt(loadData);

  try {
    // Try Groq first (free tier)
    if (groqKey) {
      const result = await callGroq(prompt, groqKey);
      if (result.success) return result;
    }

    // Fallback to OpenAI
    if (openaiKey) {
      return await callOpenAI(prompt, openaiKey);
    }

    // No AI key - return rule-based recommendation
    return generateRuleBasedRecommendation(loadData);
  } catch (error) {
    return generateRuleBasedRecommendation(loadData);
  }
}

export async function generateTripAnalysis(tripData, config = {}) {
  const { groqKey, openaiKey } = config;

  const prompt = buildTripAnalysisPrompt(tripData);

  try {
    if (groqKey) {
      const result = await callGroq(prompt, groqKey);
      if (result.success) return result;
    }

    if (openaiKey) {
      return await callOpenAI(prompt, openaiKey);
    }

    return generateRuleBasedTripAnalysis(tripData);
  } catch (error) {
    return generateRuleBasedTripAnalysis(tripData);
  }
}

export async function generateProfitInsights(financialData, config = {}) {
  const { groqKey, openaiKey } = config;

  const prompt = buildProfitInsightsPrompt(financialData);

  try {
    if (groqKey) {
      const result = await callGroq(prompt, groqKey);
      if (result.success) return result;
    }

    if (openaiKey) {
      return await callOpenAI(prompt, openaiKey);
    }

    return generateRuleBasedProfitInsights(financialData);
  } catch (error) {
    return generateRuleBasedProfitInsights(financialData);
  }
}

async function callGroq(prompt, apiKey) {
  const response = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama-3.1-70b-versatile', // Fast, free tier eligible
      messages: [
        {
          role: 'system',
          content: 'You are TrukIQ, an AI assistant specialized in trucking industry analysis. Provide concise, actionable insights for owner-operators and fleet managers. Focus on profitability, safety, and efficiency.'
        },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 500
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Groq API failed');
  }

  const data = await response.json();

  return {
    success: true,
    data: {
      response: data.choices[0]?.message?.content,
      model: 'groq/llama-3.1-70b',
      tokens: data.usage
    },
    source: 'groq'
  };
}

async function callOpenAI(prompt, apiKey) {
  const response = await fetch(`${OPENAI_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini', // Cost-effective
      messages: [
        {
          role: 'system',
          content: 'You are TrukIQ, an AI assistant specialized in trucking industry analysis. Provide concise, actionable insights for owner-operators and fleet managers.'
        },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 500
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'OpenAI API failed');
  }

  const data = await response.json();

  return {
    success: true,
    data: {
      response: data.choices[0]?.message?.content,
      model: 'openai/gpt-4o-mini',
      tokens: data.usage
    },
    source: 'openai'
  };
}

// Prompt builders
function buildLoadRecommendationPrompt(loadData) {
  return `Analyze this trucking load and provide a recommendation:

Load Details:
- Origin: ${loadData.origin}
- Destination: ${loadData.destination}
- Distance: ${loadData.miles} miles
- Rate: $${loadData.rate} (${loadData.ratePerMile ? `$${loadData.ratePerMile}/mile` : 'calculate per mile'})
- Weight: ${loadData.weight || 'Not specified'} lbs
- Equipment: ${loadData.equipment || 'Dry Van'}

Current market rate for this lane: $${loadData.marketRate || 'unknown'}/mile

Provide:
1. Accept/Decline recommendation with confidence %
2. Key factors affecting this decision
3. Negotiation suggestion if rate is low
4. Brief profit estimate

Be concise and direct.`;
}

function buildTripAnalysisPrompt(tripData) {
  return `Analyze this completed trip for an owner-operator:

Trip Summary:
- Route: ${tripData.origin} to ${tripData.destination}
- Distance: ${tripData.miles} miles
- Revenue: $${tripData.revenue}
- Fuel Cost: $${tripData.fuelCost}
- Fuel Used: ${tripData.gallons} gallons
- MPG Achieved: ${tripData.mpg}
- Drive Time: ${tripData.driveHours} hours
- Deadhead Miles: ${tripData.deadheadMiles || 0}

Provide:
1. Profitability score (1-10)
2. Key performance observations
3. One specific improvement suggestion
4. Comparison to industry benchmarks

Be concise.`;
}

function buildProfitInsightsPrompt(financialData) {
  return `Analyze this trucking operation's financial performance:

Period: ${financialData.period || 'Monthly'}
- Gross Revenue: $${financialData.revenue}
- Total Miles: ${financialData.miles}
- Fuel Expenses: $${financialData.fuelCost}
- Maintenance: $${financialData.maintenance || 0}
- Insurance: $${financialData.insurance || 0}
- Other Expenses: $${financialData.otherExpenses || 0}
- Revenue per Mile: $${financialData.revenuePerMile}
- Operating Ratio: ${financialData.operatingRatio || 'calculate'}%

Provide:
1. Overall financial health assessment
2. Top 2 areas for cost reduction
3. Revenue optimization opportunity
4. Benchmark comparison

Be direct and actionable.`;
}

// Rule-based fallbacks (no AI required)
function generateRuleBasedRecommendation(loadData) {
  const ratePerMile = loadData.ratePerMile || (loadData.rate / loadData.miles);
  const industryAvg = 2.50; // Average rate per mile

  let recommendation = 'NEUTRAL';
  let confidence = 50;
  let insights = [];

  if (ratePerMile >= industryAvg * 1.2) {
    recommendation = 'ACCEPT';
    confidence = 85;
    insights.push('Rate is 20%+ above market average');
  } else if (ratePerMile >= industryAvg) {
    recommendation = 'ACCEPT';
    confidence = 70;
    insights.push('Rate is at or above market average');
  } else if (ratePerMile >= industryAvg * 0.85) {
    recommendation = 'NEGOTIATE';
    confidence = 60;
    insights.push(`Rate is ${Math.round((1 - ratePerMile/industryAvg) * 100)}% below average. Counter at $${(loadData.miles * industryAvg).toFixed(0)}`);
  } else {
    recommendation = 'DECLINE';
    confidence = 75;
    insights.push('Rate significantly below profitable threshold');
  }

  // Factor in distance
  if (loadData.miles > 500) {
    insights.push('Long haul - factor in HOS breaks and overnight costs');
  }

  const estimatedFuelCost = (loadData.miles / 6.5) * 3.85;
  const estimatedProfit = loadData.rate - estimatedFuelCost - (loadData.miles * 0.50); // $0.50/mile other costs

  return {
    success: true,
    data: {
      recommendation,
      confidence,
      insights,
      financials: {
        ratePerMile: ratePerMile.toFixed(2),
        estimatedFuelCost: estimatedFuelCost.toFixed(2),
        estimatedProfit: estimatedProfit.toFixed(2),
        profitPerMile: (estimatedProfit / loadData.miles).toFixed(2)
      }
    },
    source: 'rule-based'
  };
}

function generateRuleBasedTripAnalysis(tripData) {
  const revenuePerMile = tripData.revenue / tripData.miles;
  const costPerMile = tripData.fuelCost / tripData.miles;
  const profitPerMile = revenuePerMile - costPerMile - 0.50; // Other costs estimate

  let score = 5;
  const observations = [];

  if (tripData.mpg >= 7) {
    score += 1;
    observations.push('Excellent fuel efficiency (7+ MPG)');
  } else if (tripData.mpg < 6) {
    score -= 1;
    observations.push('Below average fuel efficiency - check driving habits');
  }

  if (revenuePerMile >= 2.75) {
    score += 2;
    observations.push('Strong revenue per mile');
  } else if (revenuePerMile < 2.00) {
    score -= 2;
    observations.push('Revenue per mile below sustainable threshold');
  }

  if (tripData.deadheadMiles > tripData.miles * 0.15) {
    score -= 1;
    observations.push('High deadhead ratio - focus on return loads');
  }

  return {
    success: true,
    data: {
      profitabilityScore: Math.min(10, Math.max(1, score)),
      observations,
      metrics: {
        revenuePerMile: revenuePerMile.toFixed(2),
        costPerMile: costPerMile.toFixed(2),
        profitPerMile: profitPerMile.toFixed(2),
        deadheadRatio: tripData.deadheadMiles ? ((tripData.deadheadMiles / tripData.miles) * 100).toFixed(1) + '%' : '0%'
      },
      suggestion: score < 5 ? 'Focus on securing higher-paying loads and reducing deadhead' : 'Continue current strategy - performance is solid'
    },
    source: 'rule-based'
  };
}

function generateRuleBasedProfitInsights(financialData) {
  const totalExpenses = (financialData.fuelCost || 0) +
    (financialData.maintenance || 0) +
    (financialData.insurance || 0) +
    (financialData.otherExpenses || 0);

  const netProfit = financialData.revenue - totalExpenses;
  const operatingRatio = (totalExpenses / financialData.revenue) * 100;
  const profitMargin = (netProfit / financialData.revenue) * 100;

  let health = 'Healthy';
  const recommendations = [];

  if (operatingRatio > 95) {
    health = 'Critical';
    recommendations.push('Operating ratio too high - immediate cost reduction needed');
  } else if (operatingRatio > 90) {
    health = 'At Risk';
    recommendations.push('Thin margins - focus on increasing revenue per mile');
  }

  // Fuel analysis
  const fuelRatio = (financialData.fuelCost / financialData.revenue) * 100;
  if (fuelRatio > 35) {
    recommendations.push(`Fuel costs at ${fuelRatio.toFixed(1)}% of revenue - optimize routes and fuel stops`);
  }

  return {
    success: true,
    data: {
      healthAssessment: health,
      metrics: {
        netProfit: netProfit.toFixed(2),
        operatingRatio: operatingRatio.toFixed(1),
        profitMargin: profitMargin.toFixed(1),
        revenuePerMile: financialData.revenuePerMile || (financialData.revenue / financialData.miles).toFixed(2)
      },
      recommendations: recommendations.length ? recommendations : ['Operations performing well - maintain current practices'],
      benchmarks: {
        targetOperatingRatio: '85-90%',
        targetProfitMargin: '10-15%',
        targetRevenuePerMile: '$2.50-3.00'
      }
    },
    source: 'rule-based'
  };
}

export default {
  generateLoadRecommendation,
  generateTripAnalysis,
  generateProfitInsights
};
