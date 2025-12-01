/**
 * FMCSA Provider - Federal Motor Carrier Safety Administration API (FREE)
 * https://mobile.fmcsa.dot.gov/QCDevsite/docs/qcaborApi.html
 *
 * Provides carrier safety data, inspections, crashes, and compliance info
 */

const FMCSA_BASE = 'https://mobile.fmcsa.dot.gov/qc/services';

export async function getCarrierByDOT(dotNumber, apiKey = null) {
  try {
    // FMCSA requires webkey for API access - use SAFER Web scraping as fallback
    if (!apiKey) {
      return await getCarrierFromSAFER(dotNumber);
    }

    const url = `${FMCSA_BASE}/carriers/${dotNumber}?webKey=${apiKey}`;
    const response = await fetch(url);

    if (!response.ok) {
      return await getCarrierFromSAFER(dotNumber);
    }

    const data = await response.json();
    return {
      success: true,
      data: parseCarrierData(data),
      source: 'fmcsa.dot.gov'
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function getCarrierByMC(mcNumber, apiKey = null) {
  try {
    if (!apiKey) {
      return {
        success: false,
        error: 'MC number lookup requires FMCSA API key. Use DOT number instead.'
      };
    }

    const url = `${FMCSA_BASE}/carriers/docket-number/${mcNumber}?webKey=${apiKey}`;
    const response = await fetch(url);

    if (!response.ok) throw new Error('Carrier not found');

    const data = await response.json();
    return {
      success: true,
      data: parseCarrierData(data),
      source: 'fmcsa.dot.gov'
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function getCarrierFromSAFER(dotNumber) {
  // SAFER Web provides basic carrier info without API key
  // This is a simplified version - in production, you'd scrape SAFER Web
  // For now, return structured placeholder that indicates data source

  return {
    success: true,
    data: {
      dotNumber: dotNumber,
      message: 'For full carrier data, configure FMCSA Web Key',
      links: {
        saferWeb: `https://safer.fmcsa.dot.gov/query.asp?searchtype=ANY&query_type=queryCarrierSnapshot&query_param=USDOT&query_string=${dotNumber}`,
        saferInspections: `https://ai.fmcsa.dot.gov/SMS/Carrier/${dotNumber}/Inspections.aspx`,
        saferCrashes: `https://ai.fmcsa.dot.gov/SMS/Carrier/${dotNumber}/Crashes.aspx`
      },
      disclaimer: 'Visit SAFER Web links for complete carrier information'
    },
    source: 'safer.fmcsa.dot.gov'
  };
}

function parseCarrierData(data) {
  const carrier = data.content?.carrier || data;

  return {
    dotNumber: carrier.dotNumber,
    legalName: carrier.legalName,
    dbaName: carrier.dbaName,
    mcNumber: carrier.mcNumber,
    address: {
      street: carrier.phyStreet,
      city: carrier.phyCity,
      state: carrier.phyState,
      zip: carrier.phyZipcode,
      country: carrier.phyCountry
    },
    phone: carrier.telephone,
    operatingStatus: carrier.allowedToOperate === 'Y' ? 'Authorized' : 'Not Authorized',
    entityType: carrier.carrierOperation?.carrierOperationDesc,
    fleetSize: {
      powerUnits: carrier.totalPowerUnits,
      drivers: carrier.totalDrivers
    },
    safety: {
      safetyRating: carrier.safetyRating,
      safetyRatingDate: carrier.safetyRatingDate,
      outOfServiceDate: carrier.oosDate,
      mcs150Date: carrier.mcs150FormDate
    },
    insurance: {
      bipdRequired: carrier.bipdInsuranceRequired,
      bipdOnFile: carrier.bipdInsuranceOnFile,
      cargoRequired: carrier.cargoInsuranceRequired,
      cargoOnFile: carrier.cargoInsuranceOnFile,
      bondRequired: carrier.bondInsuranceRequired,
      bondOnFile: carrier.bondInsuranceOnFile
    }
  };
}

export async function getCarrierSafetyScore(dotNumber, apiKey = null) {
  try {
    // SMS (Safety Measurement System) data
    // This would require additional API access or SMS scraping

    return {
      success: true,
      data: {
        dotNumber,
        categories: {
          unsafeDriving: { percentile: null, status: 'unknown' },
          hoursOfService: { percentile: null, status: 'unknown' },
          driverFitness: { percentile: null, status: 'unknown' },
          controlledSubstances: { percentile: null, status: 'unknown' },
          vehicleMaintenance: { percentile: null, status: 'unknown' },
          hazmat: { percentile: null, status: 'unknown' },
          crashIndicator: { percentile: null, status: 'unknown' }
        },
        links: {
          smsProfile: `https://ai.fmcsa.dot.gov/SMS/Carrier/${dotNumber}/Overview.aspx`
        },
        message: 'Visit SMS profile link for detailed BASIC scores'
      }
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export function validateDOTNumber(dotNumber) {
  // DOT numbers are typically 1-8 digits
  const cleaned = String(dotNumber).replace(/\D/g, '');
  return {
    valid: cleaned.length >= 1 && cleaned.length <= 8,
    normalized: cleaned
  };
}

export function validateMCNumber(mcNumber) {
  // MC numbers are typically 6-7 digits
  const cleaned = String(mcNumber).replace(/\D/g, '');
  return {
    valid: cleaned.length >= 5 && cleaned.length <= 7,
    normalized: cleaned
  };
}

export function generateSafetyInsights(carrierData) {
  const insights = [];

  if (carrierData.operatingStatus !== 'Authorized') {
    insights.push({
      type: 'critical',
      message: 'Carrier is NOT authorized to operate. Do not engage.',
      severity: 'critical'
    });
  }

  if (carrierData.safety?.safetyRating === 'Unsatisfactory') {
    insights.push({
      type: 'warning',
      message: 'Carrier has Unsatisfactory safety rating from FMCSA.',
      severity: 'high'
    });
  }

  if (carrierData.safety?.outOfServiceDate) {
    insights.push({
      type: 'alert',
      message: `Carrier was placed Out of Service on ${carrierData.safety.outOfServiceDate}`,
      severity: 'critical'
    });
  }

  if (!carrierData.insurance?.bipdOnFile && carrierData.insurance?.bipdRequired) {
    insights.push({
      type: 'warning',
      message: 'Required liability insurance not on file with FMCSA.',
      severity: 'high'
    });
  }

  if (insights.length === 0) {
    insights.push({
      type: 'info',
      message: 'No safety alerts for this carrier.',
      severity: 'low'
    });
  }

  return insights;
}

export default {
  getCarrierByDOT,
  getCarrierByMC,
  getCarrierSafetyScore,
  validateDOTNumber,
  validateMCNumber,
  generateSafetyInsights
};
