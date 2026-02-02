// import axios from 'axios';
// import encryptionService from './encryption.js';
// import path from 'path';
// import { fileURLToPath } from 'url';
// import fs from 'fs';
// import pLimit from 'p-limit';
// import prisma from '../../../prisma/client.js';

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// class MauticAPIService {
//   /**
//    * Normalize Mautic URL
//    * @param {string} url - Mautic URL
//    * @returns {string} Normalized URL
//    */
//   normalizeUrl(url) {
//     let normalized = url.trim();
//     if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
//       normalized = 'https://' + normalized;
//     }
//     // Remove trailing slash
//     normalized = normalized.replace(/\/$/, '');
//     return normalized;
//   }

//   /**
//    * Create authenticated Mautic API client
//    * @param {Object} client - Client object with mauticUrl, username, password (encrypted)
//    * @returns {Object} Axios instance configured for Mautic API
//    */
//   createClient(client) {
//     let password;
//     try {
//       password = encryptionService.decrypt(client.password);
//     } catch (err) {
//       // Re-throw with contextual info for easier debugging
//       throw new Error(`Failed to decrypt password for Mautic client '${client.name || client.id}': ${err.message}`);
//     }
//     const normalizedUrl = this.normalizeUrl(client.mauticUrl);

//     const apiClient = axios.create({
//       baseURL: `${normalizedUrl}/api`,
//       auth: {
//         username: client.username,
//         password: password
//       },
//       headers: {
//         'Content-Type': 'application/json'
//       },
//       timeout: 300000 // ⚡ 5 minutes for MASSIVE data fetches
//     });

//     return apiClient;
//   }

//   /**
//    * Test connection to Autovation instance
//    * @param {Object} credentials - { mauticUrl, username, password }
//    * @returns {Promise<Object>} { success: boolean, message: string }
//    */
//   async testConnection(credentials) {
//     try {
//       // Ensure URL has protocol
//       const mauticUrl = this.normalizeUrl(credentials.mauticUrl);

//       const apiClient = axios.create({
//         baseURL: `${mauticUrl}/api`,
//         auth: {
//           username: credentials.username,
//           password: credentials.password
//         },
//         timeout: 30000 // 30 seconds for connection test
//       });

//       // Test with a simple API call
//       const response = await apiClient.get('/contacts', {
//         params: { limit: 1 }
//       });

//       return {
//         success: true,
//         message: 'Connection successful',
//         data: response.data
//       };
//     } catch (error) {
//       console.error('Mautic connection test failed:', error.message);
//       return {
//         success: false,
//         message: error.response?.data?.errors?.[0]?.message || error.message || 'Connection failed',
//         error: error.message
//       };
//     }
//   }

//   /**
//    * Retry helper with exponential backoff - ULTRA ROBUST!
//    */
//   async retryWithBackoff(fn, maxRetries = 5, initialDelay = 500) { // ⚡ More retries, faster initial delay
//     for (let i = 0; i < maxRetries; i++) {
//       try {
//         return await fn();
//       } catch (error) {
//         const isRetryable = 
//           error.code === 'ETIMEDOUT' ||
//           error.code === 'ECONNRESET' ||
//           error.code === 'ECONNREFUSED' || // ⚡ Added
//           error.code === 'EPIPE' || // ⚡ Added
//           error.message.includes('socket hang up') ||
//           error.message.includes('ECONNRESET') ||
//           error.response?.status === 429 || // Rate limit
//           error.response?.status === 502 || // Bad gateway
//           error.response?.status === 503 || // Service unavailable
//           error.response?.status === 504;   // ⚡ Gateway timeout
        
//         if (!isRetryable || i === maxRetries - 1) {
//           throw error;
//         }
        
//         const delay = Math.min(initialDelay * Math.pow(2, i), 30000); // ⚡ Cap at 30s
//         console.log(`   ⚠️  Retry ${i + 1}/${maxRetries} in ${delay/1000}s (${error.message})...`);
//         await new Promise(resolve => setTimeout(resolve, delay));
//       }
//     }
//   }

//   /**
//    * Fetch individual email statistics (clicks, bounces, unsubscribes)
//    * @param {Object} client - Client configuration
//    * @param {number} emailId - Mautic email ID
//    * @returns {Promise<Object>} Email statistics
//    */
//   async fetchEmailStats(client, emailId) {
//     try {
//       const apiClient = this.createClient(client);
//       const limit = 200000;

//       // Fetch with retry logic
//       const [emailStatsResp, pageHitsResp] = await this.retryWithBackoff(async () => {
//         return Promise.all([
//           apiClient.get('/stats/email_stats', {
//             params: {
//               start: 0,
//               limit: limit,
//               'where[0][col]': 'email_id',
//               'where[0][expr]': 'eq',
//               'where[0][val]': emailId
//             }
//           }),
//           apiClient.get('/stats/page_hits', {
//             params: {
//               start: 0,
//               limit: limit,
//               'where[0][col]': 'email_id',
//               'where[0][expr]': 'eq',
//               'where[0][val]': emailId
//             }
//           })
//         ]);
//       });

//       const emailStats = emailStatsResp.data.stats || [];
//       const clickStats = pageHitsResp.data.stats || [];

//       const totalSent = emailStats.length;
//       const totalOpened = emailStats.filter(s => s.is_read === 1 || s.is_read === true).length;
//       const totalBounced = emailStats.filter(s => s.is_failed === 1 || s.is_failed === true).length;
//       const totalUnsubscribed = emailStats.filter(s => s.is_unsubscribed === 1 || s.is_unsubscribed === true).length;
//       const totalClicks = clickStats.length;

//       return {
//         EmailID: emailId,
//         TotalSent: totalSent,
//         TotalOpened: totalOpened,
//         TotalBounced: totalBounced,
//         TotalUnsubscribed: totalUnsubscribed,
//         TotalClicks: totalClicks,
//         OpenRate: totalSent > 0 ? ((totalOpened / totalSent) * 100).toFixed(2) : '0.00',
//         ClickRate: totalSent > 0 ? ((totalClicks / totalSent) * 100).toFixed(2) : '0.00',
//         BounceRate: totalSent > 0 ? ((totalBounced / totalSent) * 100).toFixed(2) : '0.00'
//       };
//     } catch (error) {
//       // Silently skip failed emails - they'll be retried on next sync
//       return null;
//     }
//   }
// /**
//    * ✅ FIXED UNIQUE CLICKS AGGREGATION
//    * - parseInt() enforced
//    * - string emailId keys
//    * - verification logging
//    */
//   aggregateUniqueClicks(reportRows = []) {
//     const uniqueClicksByEmail = {};

//     for (const row of reportRows) {
//       const emailId = String(row.email_id || row.emailId || '');

//       if (!emailId) continue;

//       if (!uniqueClicksByEmail[emailId]) {
//         uniqueClicksByEmail[emailId] = 0;
//       }

//       uniqueClicksByEmail[emailId] += parseInt(row.unique_clicks || row.uniqueClicks || 0, 10);
//     }

//     console.log('✅ Unique Clicks Aggregation Result:');
//     Object.entries(uniqueClicksByEmail).forEach(([emailId, count]) => {
//       console.log(`   Email ${emailId}: ${count} unique clicks`);
//     });

//     return uniqueClicksByEmail;
//   }
//   /**
//    * Fetch all email campaigns from Mautic with enhanced stats
//    * @param {Object} client - Client configuration
//    * @param {boolean} fetchStats - Whether to fetch individual email stats (default: true)
//    * @returns {Promise<Array>} Array of email objects with stats
//    */
//   async fetchEmails(client, fetchStats = true) {
//     try {
//       const apiClient = this.createClient(client);
//       let emails = [];
//       let start = 0;
//       const limit = 5000; // ⚡ MASSIVE page size to reduce API calls
//       let hasMore = true;

//       console.log(` Fetching emails from ${client.name}...`);

//       while (hasMore) {
//         const response = await apiClient.get('/emails', {
//           params: {
//             start: start,
//             limit: limit,
//             orderBy: 'id',
//             orderByDir: 'ASC'
//           }
//         });

//         const data = response.data;

//         if (data.emails) {
//           const emailArray = Object.values(data.emails);

//           // Push emails directly - stats are already included in the list response
//           emails.push(...emailArray);

//           console.log(`   Fetched ${emails.length} emails...`);

//           // If API provides a total, use it to determine whether more pages exist.
//           const rawTotalEmails = data.total || 0;
//           const total = typeof rawTotalEmails === 'number'
//             ? rawTotalEmails
//             : parseInt(String(rawTotalEmails).replace(/[^0-9]/g, ''), 10) || 0;
//           if (total && emails.length < total) {
//             start += limit;
//             hasMore = true;
//           } else if (emailArray.length === limit) {
//             // fallback: if returned exactly limit, request next page
//             start += limit;
//             hasMore = true;
//           } else {
//             hasMore = false;
//           }
//         } else {
//           hasMore = false;
//         }
//       }

//       console.log(`✅ Total emails fetched: ${emails.length}`);

//       // ⚡ SPEED OPTIMIZATION: Skip individual stats fetching entirely!
//       // Email stats come from the /emails API response (sentCount, readCount, etc.)
//       // For detailed per-contact data, use report data instead
//       // This saves 200+ seconds on large email lists!
//       console.log(`⚡ SPEED MODE: Skipping individual stats fetch (using email list data)`);

//       return emails;
//     } catch (error) {
//       console.error('Error fetching emails:', error.message);
//       throw new Error(`Failed to fetch emails: ${error.message}`);
//     }
//   }

//   /**
//    * Fetch all campaigns from Mautic
//    * @param {Object} client - Client configuration
//    * @returns {Promise<Array>} Array of campaign objects
//    */
//   async fetchCampaigns(client) {
//     try {
//       const apiClient = this.createClient(client);
//       const campaigns = [];
//       let start = 0;
//       const limit = 5000; // ⚡ MASSIVE page size
//       let hasMore = true;

//       console.log(`🎯 Fetching campaigns from ${client.name}...`);

//       while (hasMore) {
//         const response = await apiClient.get('/campaigns', {
//           params: {
//             start: start,
//             limit: limit,
//             orderBy: 'id',
//             orderByDir: 'ASC'
//           }
//         });

//         const data = response.data;

//         if (data.campaigns) {
//           const campaignArray = Object.values(data.campaigns);
//           campaigns.push(...campaignArray);

//           console.log(`   Fetched ${campaigns.length} campaigns...`);

//           const rawTotalCampaigns = data.total || 0;
//           const total = typeof rawTotalCampaigns === 'number'
//             ? rawTotalCampaigns
//             : parseInt(String(rawTotalCampaigns).replace(/[^0-9]/g, ''), 10) || 0;
//           if (total && campaigns.length < total) {
//             start += limit;
//             hasMore = true;
//           } else if (campaignArray.length === limit) {
//             start += limit;
//             hasMore = true;
//           } else {
//             hasMore = false;
//           }
//         } else {
//           hasMore = false;
//         }
//       }

//       console.log(`✅ Total campaigns fetched: ${campaigns.length}`);
//       console.log(`   Campaign IDs: ${campaigns.map(c => c.id).join(', ')}`);
//       return campaigns;
//     } catch (error) {
//       console.error('Error fetching campaigns:', error.message);
//       throw new Error(`Failed to fetch campaigns: ${error.message}`);
//     }
//   }

//   /**
//    * Fetch all segments (lists) from Mautic with contact counts
//    * @param {Object} client - Client configuration
//    * @returns {Promise<Array>} Array of segment objects with leadCount
//    */
//   async fetchSegments(client) {
//     try {
//       const apiClient = this.createClient(client);
//       const segments = [];
//       let start = 0;
//       const limit = 5000; // ⚡ MASSIVE page size
//       let hasMore = true;

//       console.log(`📋 Fetching segments from ${client.name}...`);

//       while (hasMore) {
//         const response = await apiClient.get('/segments', {
//           params: {
//             start: start,
//             limit: limit,
//             orderBy: 'id',
//             orderByDir: 'ASC'
//           }
//         });

//         const data = response.data;

//         if (data.lists) {
//           const segmentArray = Object.values(data.lists);
//           segments.push(...segmentArray);

//           console.log(`   Fetched ${segments.length} segments...`);

//           const rawTotalSegments = data.total || 0;
//           const total = typeof rawTotalSegments === 'number'
//             ? rawTotalSegments
//             : parseInt(String(rawTotalSegments).replace(/[^0-9]/g, ''), 10) || 0;
//           if (total && segments.length < total) {
//             start += limit;
//             hasMore = true;
//           } else if (segmentArray.length === limit) {
//             start += limit;
//             hasMore = true;
//           } else {
//             hasMore = false;
//           }
//         } else {
//           hasMore = false;
//         }
//       }

//       console.log(`✅ Total segments fetched: ${segments.length}`);
      
//       // ⚡ COUNT CONTACTS FOR EACH SEGMENT
//       console.log(`\n🔍 Counting contacts for each segment...`);
      
//       // ⚡ HIGH concurrency for ultra-fast contact counting
//       const CONCURRENCY = Math.max(1, parseInt(process.env.MAUTIC_FETCH_CONCURRENCY || '20', 10)); // ⚡ 4x faster!
//       const pLimiter = pLimit(CONCURRENCY);

//       const tasks = segments.map(segment => pLimiter(async () => {
//         try {
//           // Query contacts API filtered by segment to get count
//           const contactResponse = await apiClient.get('/contacts', {
//             params: {
//               search: `segment:${segment.alias}`,
//               limit: 1, // We only need the count, not the data
//               start: 0
//             }
//           });
          

//           // Normalize total value returned by Mautic (might be a string with commas)
//           const rawTotal = contactResponse.data?.total || 0;
//           const count = typeof rawTotal === 'number'
//             ? rawTotal
//             : parseInt(String(rawTotal).replace(/[^0-9]/g, ''), 10) || 0;
//           segment.leadCount = count;

//           if (count > 0) {
//             console.log(`   ✅ ${segment.name}: ${count} contacts`);
//           } else {
//             console.log(`   ⚪ ${segment.name}: 0 contacts`);
//           }
//         } catch (error) {
//           console.error(`   ⚠️  Failed to count for segment ${segment.id} (${segment.name}): ${error.message}`);
//           segment.leadCount = 0;
//         }
//         return segment;
//       }));

//       const segmentsWithCounts = await Promise.all(tasks);

//       const totalContacts = segmentsWithCounts.reduce((sum, seg) => sum + (seg.leadCount || 0), 0);
//       console.log(`\n✅ Contact count complete! Total across all segments: ${totalContacts}`);
      
//       return segmentsWithCounts;
//     } catch (error) {
//       console.error('Error fetching segments:', error.message);
//       throw new Error(`Failed to fetch segments: ${error.message}`);
//     }
//   }

//   /**
//  * Fetch a full Mautic report and save directly to database in streaming batches
//  * This prevents memory overload and responds immediately to frontend
//  * ⚡ OPTIMIZED: Only fetches NEW data since last sync (month-based tracking)
//  * @param {Object} client - Client object containing mauticUrl, username, password, reportId
//  * @returns {Object} Report fetch status with count
//  */
//   async fetchReport(client) {
//     // Import dataService here to avoid circular dependencies
//     const { default: dataService } = await import('./dataService.js');
    
//     try {
//       const apiClient = this.createClient(client);
//       const reportId = client.reportId;

//       if (!reportId) {
//         throw new Error(`No reportId found for client: ${client.name}`);
//       }

//       let start = 0;
//       const limit = 500000; // ⚡ ULTRA MASSIVE batch size for speed
//       let hasMore = true;
//       let totalRows = 0;
//       let totalCreated = 0;
//       let totalSkipped = 0;

//       // ⚡⚡⚡ INTELLIGENT INCREMENTAL SYNC - Only fetch NEW data!
//       // Check what we already have to avoid re-fetching
//       const lastFetchedReport = await prisma.mauticEmailReport.findFirst({
//         where: { clientId: client.id },
//         orderBy: { dateSent: 'desc' },
//         select: { dateSent: true }
//       });

//       // ⚡ CRITICAL OPTIMIZATION: If we just fetched recently, skip entirely!
//       if (lastFetchedReport?.dateSent) {
//         const hoursSinceLastFetch = (Date.now() - new Date(lastFetchedReport.dateSent).getTime()) / (1000 * 60 * 60);
//         if (hoursSinceLastFetch < 1) {
//           console.log(`⚡ SUPER FAST: Data fetched within last hour, skipping report fetch!`);
//           return {
//             success: true,
//             totalRows: 0,
//             created: 0,
//             skipped: 0,
//             message: 'No new data (fetched within last hour)'
//           };
//         }
//       }

//       const dateFrom = lastFetchedReport?.dateSent
//         ? new Date(lastFetchedReport.dateSent).toISOString().split('T')[0]
//         : null;

//       console.log(`📊 Fetching & saving report ID ${reportId} for ${client.name}${dateFrom ? ` (since ${dateFrom} - INCREMENTAL!)` : ' (full sync)'}...`);

//       // Fetch and save in batches (streaming approach)
//       while (hasMore) {
//         const params = {
//           start: start,
//           limit: limit
//         };
        

//         // Add date filter for incremental sync
//         if (dateFrom) {
//           params.dateFrom = dateFrom;
//         }

//         // ⚡ Use retry logic for resilience against 429/502/503/504 errors
//         const response = await this.retryWithBackoff(async () => {
//           return await apiClient.get(`/reports/${reportId}`, { params });
//         });

//         const data = response.data;

//         if (!data || !data.data) {
//           console.warn(`⚠️ No 'data' field found in report ${reportId} response.`);
//           break;
//         }

//         const batchRows = data.data;
//         const rawTotalAvailable = data.totalResults || data.total || 0;
//         const totalAvailable = typeof rawTotalAvailable === 'number'
//           ? rawTotalAvailable
//           : parseInt(String(rawTotalAvailable).replace(/[^0-9]/g, ''), 10) || 0;
        
//         console.log(`   Batch ${Math.floor(start / limit) + 1}: Fetched ${batchRows.length} rows (Total in Mautic: ${totalAvailable || 'unknown'}, Progress: ${totalRows + batchRows.length})...`);

//         // ⚡ ULTRA FAST EXIT: If no data at all, exit immediately
//         if (batchRows.length === 0 && totalRows === 0 && totalAvailable === 0) {
//           console.log(`⚡ INSTANT EXIT: No data available (already up to date!)`);
//           hasMore = false;
//           break;
//         }

//         // Save batch immediately to database (don't accumulate in memory)
//         if (batchRows.length > 0) {
//           const saveResult = await dataService.saveEmailReports(client.id, batchRows);
//           totalCreated += saveResult.created;
//           totalSkipped += saveResult.skipped;
//           totalRows += batchRows.length;

//           console.log(`   Saved: ${saveResult.created} new, ${saveResult.skipped} duplicates (Total so far: ${totalCreated} created, ${totalSkipped} skipped)`);
//         }

//         // Determine if we should continue fetching
//         // Stop if: no data returned OR we've reached the total available
//         if (batchRows.length === 0) {
//           console.log(`✅ Stopping: No more data returned by API`);
//           hasMore = false;
//         } else if (totalAvailable > 0 && totalRows >= totalAvailable) {
//           console.log(`✅ Stopping: Reached Mautic's total (${totalRows}/${totalAvailable})`);
//           hasMore = false;
//         } else if (batchRows.length < limit && (!totalAvailable || totalRows >= totalAvailable)) {
//           // Only stop on partial batch if we don't know total OR we've reached it
//           console.log(`✅ Stopping: Partial batch received (${batchRows.length} < ${limit}) and ${totalAvailable ? 'total reached' : 'no total available'}`);
//           hasMore = false;
//         } else {
//           // Continue to next batch
//           console.log(`   ➡️  Continuing to next batch (fetched: ${totalRows}, available: ${totalAvailable || 'unknown'})...`);
//           start += batchRows.length; // Use actual rows fetched, not limit
//           hasMore = true;
//         }
//       }

//       console.log(`✅ Report complete: ${totalRows} rows fetched, ${totalCreated} saved to DB, ${totalSkipped} skipped`);

//       return {
//         success: true,
//         totalRows: totalRows,
//         created: totalCreated,
//         skipped: totalSkipped
//       };

//     } catch (error) {
//       console.error(`❌ Error fetching report for client ${client.name}:`, error.message);
//       throw new Error(`Failed to fetch report for client ${client.name}: ${error.message}`);
//     }
//     this.aggregateUniqueClicks(allRows);

//     await dataService.saveEmailReports(client.id, allRows);

//     return { success: true, totalRows: allRows.length };
  
//   }
//   // this.aggregateUniqueClicks(allRows);

//   //   await dataService.saveEmailReports(client.id, allRows);

//   //   return { success: true, totalRows: allRows.length };
//   // }

//   /**
//    * Fetch historical reports for a specific date range (used for backfilling)
//    * @param {Object} client - Client object
//    * @param {string} fromDate - Start date (YYYY-MM-DD)
//    * @param {string} toDate - End date (YYYY-MM-DD)
//    * @param {number} limit - API limit per batch
//    * @returns {Object} Fetch results
//    */
//   async fetchHistoricalReports(client, fromDate, toDate, limit = 200000) {
//     const { default: dataService } = await import('./dataService.js');
//     try {
//       const apiClient = this.createClient(client);
//       const reportId = client.reportId;

//       if (!reportId) {
//         throw new Error(`No reportId found for client: ${client.name}`);
//       }

//       // Bound the limit to a sensible default if caller passed something too large
//       const PAGE_LIMIT = Math.max(1000, Math.min(parseInt(limit, 10) || 5000, 200000));
//       const RETRIES = 6;
//       const CONCURRENCY = parseInt(process.env.MAUTIC_FETCH_CONCURRENCY || '10', 10);

//       const baseTemp = path.join(__dirname, '..', '..', '.temp_pages');
//       if (!fs.existsSync(baseTemp)) {
//         try { fs.mkdirSync(baseTemp, { recursive: true }); } catch (e) { }
//       }

//       const monthKey = (() => {
//         // derive YYYY-MM for logging and temp file storage from fromDate
//         try {
//           const d = new Date(fromDate);
//           const y = d.getFullYear();
//           const m = String(d.getMonth() + 1).padStart(2, '0');
//           return `${y}-${m}`;
//         } catch (e) { return 'unknown-month'; }
//       })();

//       // Helper: parse date strings like 'YYYY-MM-DD HH:mm:ss' into UTC Date
//       const parseToUTC = (s) => {
//         if (!s) return null;
//         // Match 'YYYY-MM-DD' or 'YYYY-MM-DD HH:MM:SS' or ISO
//         const m = String(s).trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}):(\d{2}))?/);
//         if (m) {
//           const year = Number(m[1]);
//           const month = Number(m[2]);
//           const day = Number(m[3]);
//           const hour = Number(m[4] || '0');
//           const minute = Number(m[5] || '0');
//           const second = Number(m[6] || '0');
//           return new Date(Date.UTC(year, month - 1, day, hour, minute, second));
//         }
//         const d = new Date(s);
//         return isNaN(d.getTime()) ? null : d;
//       };

//       const savePage = (page, payload) => {
//         try {
//           const dir = path.join(baseTemp, monthKey);
//           if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
//           fs.writeFileSync(path.join(dir, `page_${page}.json`), JSON.stringify(payload, null, 2));
//         } catch (e) {
//           console.warn('Failed to write temp page file:', e.message);
//         }
//       };

//       const sleep = (ms) => new Promise(r => setTimeout(r, ms));

//       async function fetchPage(page, attempt = 0) {
//         try {
//           const res = await apiClient.get(`/reports/${reportId}`, {
//             params: { page, limit: PAGE_LIMIT, dateFrom: fromDate, dateTo: toDate }
//           });
//           return res.data;
//         } catch (err) {
//           if (attempt >= RETRIES) throw err;
//           const delay = (attempt + 1) * 2000;
//           console.warn(`Retry page ${page} in ${delay / 1000}s`);
//           await sleep(delay);
//           return fetchPage(page, attempt + 1);
//         }
//       }

//       console.log(`📅 Fetching historical reports (page-mode) ${fromDate} → ${toDate} for ${client.name} (pageLimit=${PAGE_LIMIT}, concurrency=${CONCURRENCY})`);

//       // fetch first page to know totals
//       const first = await fetchPage(1);
//       if (!first || !Array.isArray(first.data)) {
//         console.warn('⚠️ First page returned no data, aborting historical month fetch');
//         return { success: true, created: 0, skipped: 0, totalRows: 0, dateRange: { from: fromDate, to: toDate } };
//       }

//       const total = parseInt(first.totalResults || first.total || first.data.length || 0, 10) || first.data.length;
//       const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

//       console.log(`   Month ${monthKey}: total records in Mautic: ${total} → pages: ${totalPages}`);

//       // save first page and persist immediately
//       savePage(1, first);
//       let totalCreated = 0;
//       let totalSkipped = 0;
//       if (first.data.length > 0) {
//         const res = await dataService.saveEmailReports(client.id, first.data);
//         totalCreated += res.created;
//         totalSkipped += res.skipped;
//       }

//       if (totalPages > 1) {
//         const limiter = pLimit(CONCURRENCY);
//         const tasks = [];
//         for (let p = 2; p <= totalPages; p++) {
//           tasks.push(limiter(async () => {
//             const payload = await fetchPage(p);
//             if (!payload || !Array.isArray(payload.data)) return { created: 0, skipped: 0 };
//             savePage(p, payload);
//             try {
//               const r = await dataService.saveEmailReports(client.id, payload.data);
//               return r;
//             } catch (e) {
//               console.error(`Error saving page ${p} for ${monthKey}:`, e.message);
//               // try once per-row fallback inside dataService.saveEmailReports already handles failures
//               return { created: 0, skipped: 0 };
//             }
//           }));
//         }

//         const results = await Promise.all(tasks);
//         for (const r of results) {
//           if (r) {
//             totalCreated += r.created || 0;
//             totalSkipped += r.skipped || 0;
//           }
//         }
//       }

//       // mark month as fetched to skip future re-fetches (atomic & safe for concurrency)
//       try {
//         // Attempt to insert; skipDuplicates prevents unique-constraint errors
//         // parse to UTC to avoid timezone offsets when storing in DB
//         const parsedFrom = parseToUTC(fromDate) || new Date(fromDate);
//         const parsedTo = parseToUTC(toDate) || new Date(toDate);

//         await prisma.mauticFetchedMonth.createMany({
//           data: [{
//             clientId: client.id,
//             yearMonth: monthKey,
//             from: parsedFrom,
//             to: parsedTo
//           }],
//           skipDuplicates: true
//         });

//         // Ensure from/to are up-to-date (updateMany is safe even if no row exists)
//         try {
//           await prisma.mauticFetchedMonth.updateMany({
//             where: { clientId: client.id, yearMonth: monthKey },
//             data: { from: parsedFrom, to: parsedTo }
//           });
//         } catch (uErr) {
//           // updateMany shouldn't typically fail; log for diagnostics
//           console.warn('Failed to update fetched-month from/to (non-fatal):', uErr.message || uErr);
//         }
//       } catch (e) {
//         // Non-fatal: we don't want the entire backfill to fail because of marker writes
//         console.warn('Failed to mark fetched month (non-fatal):', e.message || e);
//       }

//       console.log(`✅ Historical month ${monthKey} complete: ${totalCreated} created, ${totalSkipped} skipped`);

//       return {
//         success: true,
//         totalRows: total,
//         created: totalCreated,
//         skipped: totalSkipped,
//         dateRange: { from: fromDate, to: toDate }
//       };
//     } catch (error) {
//       console.error(`❌ Error fetching historical reports:`, error.message);
//       throw new Error(`Failed to fetch historical reports: ${error.message}`);
//     }
//   }
  

//   /**
//    * Sync all data for a client (emails, campaigns, segments, reports)
//    * Email reports are saved to database during fetch (streaming)
//    * ⚡ ULTRA OPTIMIZED: Skips metadata on incremental sync for 1000x speed!
//    * @param {Object} client - Client configuration
//    * @returns {Promise<Object>} Sync results
//    */
//   async syncAllData(client) {
//     try {
//       console.log(`🔄 Starting sync for ${client.name}...`);

//       // ⚡⚡⚡ SPEED BOOST: Check if we have any data already
//       const hasExistingData = await prisma.mauticEmail.count({
//         where: { clientId: client.id }
//       }) > 0;

//       let emails = [];
//       let campaigns = [];
//       let segments = [];

//       if (!hasExistingData) {
//         // Full initial sync: fetch metadata (but skip slow individual stats!)
//         console.log(`🚀 INITIAL SYNC - Fetching metadata (emails/campaigns/segments)...`);
//         const results = await Promise.all([
//           this.fetchEmails(client, false), // ⚡ FALSE = NO individual stats fetch!
//           this.fetchCampaigns(client),
//           this.fetchSegments(client)
//         ]);
//         emails = results[0] || [];
//         campaigns = results[1] || [];
//         segments = results[2] || [];
//       } else {
//         console.log(`⚡⚡⚡ INCREMENTAL SYNC for ${client.name} — SKIPPING metadata fetch for MAXIMUM SPEED! ⚡⚡⚡`);
//       }

//       // Retrieve unique contact count from Mautic (avoid summing segment counts which may double-count)
//       try {
//         const apiClient = this.createClient(client);
//         const contactResp = await apiClient.get('/contacts', { params: { start: 0, limit: 1, search: '!is:anonymous' } });
//         const rawTotal = contactResp.data?.total || 0;
//         const uniqueContacts = typeof rawTotal === 'number' ? rawTotal : parseInt(String(rawTotal).replace(/[^0-9]/g, ''), 10) || 0;

//         // Update client totals in DB for quick metrics access
//         try {
//           const updateData = { totalContacts: uniqueContacts };
//           // Only overwrite metadata totals if we fetched them in this run
//           if (emails && emails.length > 0) updateData.totalEmails = emails.length;
//           if (campaigns && campaigns.length > 0) updateData.totalCampaigns = campaigns.length;
//           if (segments && segments.length > 0) updateData.totalSegments = segments.length;

//           await prisma.mauticClient.update({ where: { id: client.id }, data: updateData });
//           console.log(`   ✅ Updated client totals for ${client.name}: contacts=${uniqueContacts}, emails=${emails.length}, campaigns=${campaigns.length}, segments=${segments.length}`);
//         } catch (uErr) {
//           console.warn('Failed to update mauticClient totals (non-fatal):', uErr.message || uErr);
//         }
//       } catch (countErr) {
//         console.warn('Failed to fetch unique contacts count from Mautic (non-fatal):', countErr.message || countErr);
//       }

//       // Fetch report data AFTER metadata succeeds (prevents background execution on error)
//       // This is a long-running operation that saves directly to DB
//       const emailReportResult = await this.fetchReport(client);

//       return {
//         success: true,
//         data: {
//           emails,
//           campaigns,
//           segments,
//           emailReports: {
//             totalRows: emailReportResult.totalRows,
//             created: emailReportResult.created,
//             skipped: emailReportResult.skipped
//           }
//         }
//       };
//     } catch (error) {
//       console.error('Error syncing data:', error.message);
//       return {
//         success: false,
//         error: error.message
//       };
//     }
//   }
// }

// export default new MauticAPIService();




// import axios from 'axios';
// import encryptionService from './encryption.js';
// import path from 'path';
// import { fileURLToPath } from 'url';
// import fs from 'fs';
// import pLimit from 'p-limit';
// import prisma from '../../../prisma/client.js';

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// class MauticAPIService {

//   normalizeUrl(url) {
//     let normalized = url.trim();
//     if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
//       normalized = 'https://' + normalized;
//     }
//     return normalized.replace(/\/$/, '');
//   }

//   createClient(client) {
//     const password = encryptionService.decrypt(client.password);
//     const baseURL = `${this.normalizeUrl(client.mauticUrl)}/api`;

//     return axios.create({
//       baseURL,
//       auth: { username: client.username, password },
//       headers: { 'Content-Type': 'application/json' },
//       timeout: 300000
//     });
//   }

//   async retryWithBackoff(fn, retries = 5, delay = 500) {
//     for (let i = 0; i < retries; i++) {
//       try {
//         return await fn();
//       } catch (e) {
//         if (i === retries - 1) throw e;
//         await new Promise(r => setTimeout(r, delay * (i + 1)));
//       }
//     }
//   }

//   /**
//    * FETCH EMAILS (metadata only)
//    */
//   async fetchEmails(client) {
//     const apiClient = this.createClient(client);
//     const emails = [];
//     let start = 0;
//     const limit = 5000;
//     let hasMore = true;

//     console.log(`📧 Fetching emails for ${client.name}...`);

//     while (hasMore) {
//       const res = await apiClient.get('/emails', {
//         params: { start, limit, orderBy: 'id', orderByDir: 'ASC' }
//       });

//       if (!res.data?.emails) break;

//       const batch = Object.values(res.data.emails);
//       emails.push(...batch);

//       start += limit;
//       hasMore = batch.length === limit;
//     }

//     console.log(`✅ Emails fetched: ${emails.length}`);
//     return emails;
//   }

//   /**
//    * FETCH CAMPAIGNS
//    */
//   async fetchCampaigns(client) {
//     const apiClient = this.createClient(client);
//     const campaigns = [];
//     let start = 0;
//     const limit = 5000;

//     while (true) {
//       const res = await apiClient.get('/campaigns', {
//         params: { start, limit }
//       });

//       if (!res.data?.campaigns) break;

//       const batch = Object.values(res.data.campaigns);
//       campaigns.push(...batch);

//       if (batch.length < limit) break;
//       start += limit;
//     }

//     return campaigns;
//   }

//   /**
//    * FETCH SEGMENTS
//    */
//   async fetchSegments(client) {
//     const apiClient = this.createClient(client);
//     const segments = [];
//     let start = 0;
//     const limit = 5000;

//     while (true) {
//       const res = await apiClient.get('/segments', {
//         params: { start, limit }
//       });

//       if (!res.data?.lists) break;

//       const batch = Object.values(res.data.lists);
//       segments.push(...batch);

//       if (batch.length < limit) break;
//       start += limit;
//     }

//     return segments;
//   }

//   /**
//    * FETCH REPORTS (ACTIVITY ONLY)
//    */
//   async fetchReport(client) {
//     const { default: dataService } = await import('./dataService.js');
//     const apiClient = this.createClient(client);
//     const reportId = client.reportId;

//     if (!reportId) throw new Error('Missing reportId');

//     let start = 0;
//     const limit = 500000;
//     let hasMore = true;

//     while (hasMore) {
//       const res = await this.retryWithBackoff(() =>
//         apiClient.get(`/reports/${reportId}`, { params: { start, limit } })
//       );

//       const rows = res.data?.data || [];
//       if (rows.length === 0) break;

//       await dataService.saveEmailReports(client.id, rows);
//       start += rows.length;

//       hasMore = rows.length === limit;
//     }

//     return { success: true };
//   }

//   /**
//    * 🔥 MAIN SYNC METHOD (FIXED)
//    */
//   async syncAllData(client) {
//     const { default: dataService } = await import('./dataService.js');

//     console.log(`🔄 Sync started for ${client.name}`);

//     const hasEmails = await prisma.mauticEmail.count({
//       where: { clientId: client.id }
//     }) > 0;

//     let emails = [];
//     let campaigns = [];
//     let segments = [];

//     if (!hasEmails) {
//       console.log(`🚀 Initial sync – fetching metadata`);

//       [emails, campaigns, segments] = await Promise.all([
//         this.fetchEmails(client),
//         this.fetchCampaigns(client),
//         this.fetchSegments(client)
//       ]);

//       // ✅ THIS WAS MISSING — NOW FIXED
//       if (emails.length > 0) {
//         console.log(`💾 Saving ${emails.length} emails to DB...`);
//         await dataService.saveEmails(client.id, emails);
//       }
//     } else {
//       console.log(`⚡ Incremental sync – skipping metadata`);
//     }

//     // Fetch report data (activity)
//     await this.fetchReport(client);

//     return {
//       success: true,
//       counts: {
//         emails: emails.length,
//         campaigns: campaigns.length,
//         segments: segments.length
//       }
//     };
//   }
// }

// export default new MauticAPIService();




import axios from 'axios';
import encryptionService from './encryption.js';
import prisma from '../../../prisma/client.js';

class MauticAPIService {

  /* =========================
     Utilities
  ========================= */

  normalizeUrl(url) {
    let normalized = url.trim();
    if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
      normalized = 'https://' + normalized;
    }
    return normalized.replace(/\/$/, '');
  }

  createClient(client) {
    const password = encryptionService.decrypt(client.password);
    return axios.create({
      baseURL: `${this.normalizeUrl(client.mauticUrl)}/api`,
      auth: { username: client.username, password },
      headers: { 'Content-Type': 'application/json' },
      timeout: 300000
    });
  }

  async retryWithBackoff(fn, retries = 5, delay = 500) {
    for (let i = 0; i < retries; i++) {
      try {
        return await fn();
      } catch (e) {
        if (i === retries - 1) throw e;
        await new Promise(r => setTimeout(r, delay * (i + 1)));
      }
    }
  }

  /* =========================
     FETCH EMAIL METADATA
  ========================= */

  async fetchEmails(client) {
    const apiClient = this.createClient(client);
    const emails = [];
    let start = 0;
    const limit = 5000;

    console.log(`📧 Fetching emails for ${client.name}...`);

    while (true) {
      const res = await apiClient.get('/emails', {
        params: { start, limit, orderBy: 'id', orderByDir: 'ASC' }
      });

      if (!res.data?.emails) break;

      const batch = Object.values(res.data.emails);
      emails.push(...batch);

      if (batch.length < limit) break;
      start += limit;
    }

    console.log(`✅ Emails fetched: ${emails.length}`);
    return emails;
  }

  /* =========================
     FETCH EMAIL STATS (BULK)
  ========================= */

  /**
 * Fetch stats for multiple emails (clicks, bounces, unsubscribes,unique clicks)
 */
async fetchEmailStatsBulk(client, emailIds) {
  const apiClient = this.createClient(client);
  const statsByEmail = {};

  for (const emailId of emailIds) {
    try {
      const [emailStatsRes, pageHitsRes] = await Promise.all([
        apiClient.get('/stats/email_stats', {
          params: {
            'where[0][col]': 'email_id',
            'where[0][expr]': 'eq',
            'where[0][val]': emailId
          }
        }),
        apiClient.get('/stats/page_hits', {
          params: {
            'where[0][col]': 'email_id',
            'where[0][expr]': 'eq',
            'where[0][val]': emailId
          }
        })
      ]);

      const emailStats = emailStatsRes.data.stats || [];
      const pageHits = pageHitsRes.data.stats || [];

      const sent = emailStats.length;
      const opened = emailStats.filter(r => r.is_read).length;
      const bounced = emailStats.filter(r => r.is_failed).length;
      const unsubscribed = emailStats.filter(r => r.is_unsubscribed).length;
      const uniqueClicks = new Set(pageHits.map(p => p.lead_id)).size;

      statsByEmail[String(emailId)] = {
        sentCount: sent,
        readCount: opened,
        clickedCount: pageHits.length,
        uniqueClicks,
        bounced,
        unsubscribed
      };
    } catch (err) {
      console.warn(`⚠️ Stats fetch failed for email ${emailId}`);
    }
  }

  return statsByEmail;
}

/**
 * Merge stats into email objects
 */
mergeEmailStats(emails, statsByEmail) {
  return emails.map(email => {
    const stats = statsByEmail[String(email.id)] || {};
    return {
      ...email,
      sentCount: stats.sentCount || 0,
      readCount: stats.readCount || 0,
      clickedCount: stats.clickedCount || 0,
      uniqueClicks: stats.uniqueClicks || 0,
      bounced: stats.bounced || 0,
      unsubscribed: stats.unsubscribed || 0
    };
  });
}


  /* =========================
     FETCH CAMPAIGNS
  ========================= */

  async fetchCampaigns(client) {
    const apiClient = this.createClient(client);
    const campaigns = [];
    let start = 0;
    const limit = 5000;

    while (true) {
      const res = await apiClient.get('/campaigns', { params: { start, limit } });
      if (!res.data?.campaigns) break;

      const batch = Object.values(res.data.campaigns);
      campaigns.push(...batch);

      if (batch.length < limit) break;
      start += limit;
    }

    return campaigns;
  }

  /* =========================
     FETCH SEGMENTS
  ========================= */

  async fetchSegments(client) {
    const apiClient = this.createClient(client);
    const segments = [];
    let start = 0;
    const limit = 5000;

    while (true) {
      const res = await apiClient.get('/segments', { params: { start, limit } });
      if (!res.data?.lists) break;

      const batch = Object.values(res.data.lists);
      segments.push(...batch);

      if (batch.length < limit) break;
      start += limit;
    }

    return segments;
  }

  /* =========================
     FETCH REPORT (ACTIVITY)
  ========================= */

  async fetchReport(client) {
    const { default: dataService } = await import('./dataService.js');
    const apiClient = this.createClient(client);

    if (!client.reportId) throw new Error('Missing reportId');

    let start = 0;
    const limit = 500000;

    while (true) {
      const res = await this.retryWithBackoff(() =>
        apiClient.get(`/reports/${client.reportId}`, { params: { start, limit } })
      );

      const rows = res.data?.data || [];
      if (rows.length === 0) break;

      await dataService.saveEmailReports(client.id, rows);
      start += rows.length;

      if (rows.length < limit) break;
    }
  }

  /* =========================
     MAIN SYNC METHOD
  ========================= */

//   async syncAllData(client) {
//     const { default: dataService } = await import('./dataService.js');

//     console.log(`🔄 Sync started for ${client.name}`);

//     const hasEmails =
//       (await prisma.mauticEmail.count({ where: { clientId: client.id } })) > 0;

//     let emails = [];
//     let campaigns = [];
//     let segments = [];

//     if (!hasEmails) {
//       console.log(`🚀 Initial sync – fetching metadata`);

//       [emails, campaigns, segments] = await Promise.all([
//         this.fetchEmails(client),
//         this.fetchCampaigns(client),
//         this.fetchSegments(client)
//       ]);

//       if (emails.length > 0) {
//         console.log(`📊 Fetching email stats...`);
//         const emailIds = emails.map(e => e.id);

//         const stats = await this.fetchEmailStatsBulk(client, emailIds);
//         const enrichedEmails = this.mergeEmailStats(emails, stats);

//         console.log(`💾 Saving emails with stats...`);
//         await dataService.saveEmails(client.id, enrichedEmails);
//       }
//     } else {
//       console.log(`⚡ Incremental sync – skipping metadata`);
//     }

//     // Always fetch activity report
//     // Fetch report data (activity)
// await this.fetchReport(client);

// // 🔥 ADD THIS LINE
// await dataService.updateEmailStatsFromReports(client.id);


//     return {
//       success: true,
//       counts: {
//         emails: emails.length,
//         campaigns: campaigns.length,
//         segments: segments.length
//         // Fetch report data (activity)




//       }
//     };
//   }
// }

/**
 * 🔥 MAIN SYNC METHOD (FINAL – WITH CLICKS + UNIQUE CLICKS)
 */
async syncAllData(client) {
if (!hasEmails) {
  console.log(`🚀 Initial sync – fetching metadata`);

  [emails, campaigns, segments] = await Promise.all([
    this.fetchEmails(client),
    this.fetchCampaigns(client),
    this.fetchSegments(client)
   
  ]);

  if (emails.length > 0) {
    console.log(`📊 Fetching email stats (clicks, bounces, unsubscribes)...`);

    const emailIds = emails.map(e => e.id);
    const stats = await this.fetchEmailStatsBulk(client, emailIds);
    const enrichedEmails = this.mergeEmailStats(emails, stats);

    console.log(`💾 Saving emails with full stats...`);
    await dataService.saveEmails(client.id, enrichedEmails);
  }
}

}

}
export default new MauticAPIService();
