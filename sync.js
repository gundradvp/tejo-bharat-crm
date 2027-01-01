(async () => {
  let fs, path, https, execSync;
  if (typeof require !== 'undefined') {
    fs = require('fs');
    path = require('path');
    https = require('https');
    execSync = require('child_process').execSync;
  } else {
    fs = (await import('fs')).default;
    path = (await import('path')).default;
    https = (await import('https')).default;
    execSync = (await import('child_process')).execSync;
  }

  let req = typeof require !== 'undefined' ? require : null;
  if (!req) {
    const { createRequire } = await import('module');
    req = createRequire(path.resolve('package.json'));
  }

  const COMMIT_SHA = 'main';

const filesToSync = [
  'WHATSAPP_SETUP_GUIDE.md',
  'index.html',
  'package-lock.json',
  'package.json',
  'public/_redirects',
  'public/all_state_snumbers_catalog.json',
  'public/data/anakapalli.json',
  'public/dcr_supply_chain_master.json',
  'public/icon-192.png',
  'public/icon-512.png',
  'public/logo.png',
  'public/manifest.json',
  'public/national_portal_filters.json',
  'public/national_portal_summary.json',
  'public/s_numbers_ground_reports.json',
  'public/service-worker.js',
  'public/vendor_contacts_master.json',
  'scripts/dcr_master_helpers.d.mts',
  'scripts/dcr_master_helpers.mjs',
  'scripts/dcrportal_network_inspector.user.js',
  'scripts/sync_dcr_master_to_supabase.mjs',
  'src/App.tsx',
  'src/components/Activity/ActivityTimeline.tsx',
  'src/components/Activity/UserActivityModal.tsx',
  'src/components/Admin/BankStatementPartyLedger.tsx',
  'src/components/Admin/CopyStatementViewer.tsx',
  'src/components/Admin/GSTDisbursalManager.tsx',
  'src/components/Attendance/AttendanceCalendar.tsx',
  'src/components/Attendance/AttendanceDetailView.tsx',
  'src/components/Attendance/AttendanceNavigation.tsx',
  'src/components/Attendance/AttendanceReports.tsx',
  'src/components/Attendance/AttendanceTracker.tsx',
  'src/components/Attendance/LeaveApplicationForm.tsx',
  'src/components/Attendance/LeaveManagement.tsx',
  'src/components/Auth/ForgotPasswordForm.tsx',
  'src/components/Auth/LoginForm.tsx',
  'src/components/Auth/ResetPasswordForm.tsx',
  'src/components/Auth/SignupForm.tsx',
  'src/components/Common/CascadingLocationSelector.tsx',
  'src/components/Common/ErrorBoundary.tsx',
  'src/components/Common/ImportProgressWidget.tsx',
  'src/components/Common/MultiSelectDropdown.tsx',
  'src/components/Common/Pagination.tsx',
  'src/components/Customers/Agreement.tsx',
  'src/components/Customers/AnnexureC.tsx',
  'src/components/Customers/BulkImport.tsx',
  'src/components/Customers/CustomerDetailsForm.tsx',
  'src/components/Customers/CustomerExcelView.tsx',
  'src/components/Customers/CustomerFinancePage.tsx',
  'src/components/Customers/CustomerForm.tsx',
  'src/components/Customers/CustomerInventoryTracking.tsx',
  'src/components/Customers/CustomerList.tsx',
  'src/components/Customers/CustomerOverview.tsx',
  'src/components/Customers/CustomerPaymentTracking.tsx',
  'src/components/Customers/CustomerQuickViewModal.tsx',
  'src/components/Customers/CustomerTechnicalDetailsModal.tsx',
  'src/components/Customers/CustomerWorkflowChecklist.tsx',
  'src/components/Customers/DocumentPrintPage.tsx',
  'src/components/Customers/EnhancedQuotationGenerator.tsx',
  'src/components/Customers/ExpenseTracking.tsx',
  'src/components/Customers/FinancialOverview.tsx',
  'src/components/Customers/FinancialSummaryEditor.tsx',
  'src/components/Customers/LoanDisbursementTracking.tsx',
  'src/components/Customers/LostCustomerNationalPortalCard.tsx',
  'src/components/Customers/MarginTracking.tsx',
  'src/components/Customers/ProjectWorkflowManager.tsx',
  'src/components/Customers/Quotation.tsx',
  'src/components/Customers/QuotationManagement.tsx',
  'src/components/Customers/QuotationPage.tsx',
  'src/components/Customers/SecondTranchePendingList.tsx',
  'src/components/Customers/SuryaGharDetailedImport.tsx',
  'src/components/Dashboard/AdminDashboard.tsx',
  'src/components/Dashboard/AgentDashboard.tsx',
  'src/components/Dashboard/EmployeeDashboard.tsx',
  'src/components/Dashboard/FinancialDashboard.tsx',
  'src/components/Dashboard/StatCard.tsx',
  'src/components/Dashboard/SuperAdminDashboard.tsx',
  'src/components/Debug/ConnectionTest.tsx',
  'src/components/Debug/LocationDataTest.tsx',
  'src/components/Documentation/DocumentationPage.tsx',
  'src/components/Documents/CentralUploadCenter.tsx',
  'src/components/Documents/CustomerDocuments.tsx',
  'src/components/Documents/DocumentManagementDashboard.tsx',
  'src/components/Documents/QuickDocumentUpload.tsx',
  'src/components/Documents/SolarDocumentUpload.tsx',
  'src/components/EBCustomers/EBBillImport.tsx',
  'src/components/EBCustomers/EBCustomerDetailModal.tsx',
  'src/components/EBCustomers/EBCustomerImport.tsx',
  'src/components/EBCustomers/EBCustomerImportProgressWidget.tsx',
  'src/components/EBCustomers/EBCustomerList.tsx',
  'src/components/GST/GSTFilingTracker.tsx',
  'src/components/GST/GSTInputTaxCreditHub.tsx',
  'src/components/Items/ItemsManagement.tsx',
  'src/components/JSP/Dashboard/JSPDashboard.tsx',
  'src/components/JSP/Hierarchy/HierarchyBrowser.tsx',
  'src/components/JSP/Hierarchy/LocationStats.tsx',
  'src/components/JSP/Incharges/InchargeManagement.tsx',
  'src/components/JSP/Members/KriyaImport.tsx',
  'src/components/JSP/Members/KriyaMemberList.tsx',
  'src/components/Layout/Navbar.tsx',
  'src/components/Layout/Sidebar.tsx',
  'src/components/LeadGenerators/LeadGeneratorManagement.tsx',
  'src/components/NationalPortal/ImportDcrChainsModal.tsx',
  'src/components/NationalPortal/NationalPortalApps.tsx',
  'src/components/NationalPortal/NationalPortalDetailModal.tsx',
  'src/components/NationalPortal/NationalPortalImportModal.tsx',
  'src/components/NationalPortal/VendorCombobox.tsx',
  'src/components/Notes/AddNoteForm.tsx',
  'src/components/Notes/CustomerNotes.tsx',
  'src/components/Notes/NotesList.tsx',
  'src/components/PWA/InstallPrompt.tsx',
  'src/components/Prospects/AreaCodeFilter.tsx',
  'src/components/Prospects/ProspectDetailModal.tsx',
  'src/components/Prospects/ProspectFollowupsWidget.tsx',
  'src/components/Prospects/ProspectImport.tsx',
  'src/components/Prospects/ProspectImportProgressWidget.tsx',
  'src/components/Prospects/ProspectList.tsx',
  'src/components/Quotations/QuotationForm.tsx',
  'src/components/Quotations/QuotationsList.tsx',
  'src/components/SNumbers/SNumberDetailModal.tsx',
  'src/components/SNumbers/SNumbersDashboard.tsx',
  'src/components/SNumbers/VendorSupplyChainModal.tsx',
  'src/components/SNumbers/seedSNumbers.ts',
  'src/components/Settings/CustomStatusManagement.tsx',
  'src/components/Settings/DriveFolderMapping.tsx',
  'src/components/Settings/LocationManagement.tsx',
  'src/components/Settings/LookupManagement.tsx',
  'src/components/Settings/MasterDataManagement.tsx',
  'src/components/Settings/ProfileManagement.tsx',
  'src/components/Settings/SystemHealthDashboard.tsx',
  'src/components/Settings/TenantSettings.tsx',
  'src/components/StickyNotes/StickyNotesDrawer.tsx',
  'src/components/SuperAdmin/TenantManagement.tsx',
  'src/components/Tasks/MicrosoftToDo/MicrosoftToDoHub.tsx',
  'src/components/Tasks/MicrosoftToDo/ToDoDetailPane.tsx',
  'src/components/Tasks/MicrosoftToDo/ToDoMainView.tsx',
  'src/components/Tasks/MicrosoftToDo/ToDoSidebar.tsx',
  'src/components/Tasks/MicrosoftToDo/ToDoTaskItem.tsx',
  'src/components/Tasks/TaskForm.tsx',
  'src/components/Tasks/TaskList.tsx',
  'src/components/Tasks/TaskTimer.tsx',
  'src/components/Tasks/TasksByUser.tsx',
  'src/components/Users/UserManagement.tsx',
  'src/components/Vendors/DashboardMetrics.tsx',
  'src/components/Vendors/ExportBackupModal.tsx',
  'src/components/Vendors/FollowUpQueue.tsx',
  'src/components/Vendors/ImportDistrictModal.tsx',
  'src/components/Vendors/KanbanBoard.tsx',
  'src/components/Vendors/PowerDialerModal.tsx',
  'src/components/Vendors/SalesPitchDrawer.tsx',
  'src/components/Vendors/VendorCRMHub.tsx',
  'src/components/Vendors/VendorDetailModal.tsx',
  'src/components/Vendors/VendorList.tsx',
  'src/components/WhatsApp/WhatsAppCampaigns.tsx',
  'src/components/WhatsApp/WhatsAppHub.tsx',
  'src/components/WhatsApp/WhatsAppInbox.tsx',
  'src/components/WhatsApp/WhatsAppSettings.tsx',
  'src/components/WhatsApp/WhatsAppTemplates.tsx',
  'src/components/Workflow/WorkflowManagement.tsx',
  'src/components/Workflow/WorkflowProgressView.tsx',
  'src/components/Workflow/WorkflowStageChanger.tsx',
  'src/contexts/AuthContext.tsx',
  'src/contexts/EBImportContext.tsx',
  'src/contexts/ImportProgressContext.tsx',
  'src/contexts/ProspectImportContext.tsx',
  'src/contexts/SidebarContext.tsx',
  'src/contexts/TenantContext.tsx',
  'src/contexts/ThemeContext.tsx',
  'src/contexts/UserActivityContext.tsx',
  'src/data/areaCodes.json',
  'src/data/bankStatementData.ts',
  'src/data/copyStatementData.ts',
  'src/data/customers/EBData_-_Sheet1.csv',
  'src/data/customers/sample_data_-_Sheet1.csv',
  'src/data/gstTrancheInitialData.ts',
  'src/data/kakinadaAreaCodes.json',
  'src/hooks/useLocations.ts',
  'src/index.css',
  'src/lib/apepdclGroundReport.ts',
  'src/lib/areaCodeCatalog.ts',
  'src/lib/csvParser.ts',
  'src/lib/dcrHierarchyUtils.ts',
  'src/lib/documentExtractor.ts',
  'src/lib/documentMatchingService.ts',
  'src/lib/ebApi.ts',
  'src/lib/ebBillParser.ts',
  'src/lib/ebParser.ts',
  'src/lib/googleDrive.ts',
  'src/lib/gstPortalApi.ts',
  'src/lib/importCustomers.ts',
  'src/lib/inventoryApi.ts',
  'src/lib/jsonParser.ts',
  'src/lib/jspLocationData.ts',
  'src/lib/locationApi.ts',
  'src/lib/nationalPortalApi.ts',
  'src/lib/notesApi.ts',
  'src/lib/pmsuryaWebSync.ts',
  'src/lib/prospectApi.ts',
  'src/lib/prospectParser.ts',
  'src/lib/sNumbersIndexedDB.ts',
  'src/lib/solarDocumentExtractor.ts',
  'src/lib/stickyNotesStorage.ts',
  'src/lib/supabase.ts',
  'src/lib/themes.ts',
  'src/lib/todoStorage.ts',
  'src/lib/userActivityTracker.ts',
  'src/lib/vendorCRMStorage.ts',
  'src/lib/vendorContactsService.ts',
  'src/lib/whatsappApi.ts',
  'src/lib/whatsappStorage.ts',
  'src/main.tsx',
  'src/modules/quotation-app/App.tsx',
  'src/modules/quotation-app/BillingModule.tsx',
  'src/modules/quotation-app/components/AddItemsToBillModal.tsx',
  'src/modules/quotation-app/components/BranchModal.tsx',
  'src/modules/quotation-app/components/EwayBillForm.tsx',
  'src/modules/quotation-app/components/ItemModal.tsx',
  'src/modules/quotation-app/components/ItemsList.tsx',
  'src/modules/quotation-app/components/ManageDropdownsModal.tsx',
  'src/modules/quotation-app/components/Navbar.tsx',
  'src/modules/quotation-app/components/OffGridCalculatorModal.tsx',
  'src/modules/quotation-app/components/PartiesList.tsx',
  'src/modules/quotation-app/components/PartyForm.tsx',
  'src/modules/quotation-app/components/PaymentInDetailView.tsx',
  'src/modules/quotation-app/components/PaymentInModal.tsx',
  'src/modules/quotation-app/components/QuotationForm.tsx',
  'src/modules/quotation-app/components/QuotationPreview.tsx',
  'src/modules/quotation-app/components/QuotationsList.tsx',
  'src/modules/quotation-app/components/ShareWhatsAppModal.tsx',
  'src/modules/quotation-app/components/Sidebar.tsx',
  'src/modules/quotation-app/data/historicalParties.json',
  'src/modules/quotation-app/data/historicalQuotations.json',
  'src/modules/quotation-app/index.ts',
  'src/modules/quotation-app/lib/autoFitProposal.ts',
  'src/modules/quotation-app/lib/gstLookup.ts',
  'src/modules/quotation-app/lib/quoteNumberGenerator.ts',
  'src/modules/quotation-app/lib/solarYieldLookup.ts',
  'src/modules/quotation-app/lib/supabase.ts',
  'src/modules/quotation-app/lib/wordTemplateExporter.ts',
  'src/modules/quotation-app/print.css',
  'src/modules/quotation-app/supabase/schema.sql',
  'src/modules/quotation-app/types/quotation.ts',
  'src/types/stickyNotes.ts',
  'src/types/todo.ts',
  'src/types/userActivity.ts',
  'src/types/vendorCRM.ts',
  'src/types/whatsapp.ts',
  'src/vite-env.d.ts',
  'supabase/LATEST_MIGRATIONS_BUNDLE.sql',
  'supabase/functions/whatsapp-webhook/index.ts',
  'supabase/migrations/20261227215000_create_bank_statement_assignments.sql',
  'tailwind.config.js',
  'tsconfig.app.json',
  'tsconfig.json',
  'tsconfig.node.json',
  'vercel.json',
  'vite.config.ts'
];

function fetchWithHttps(url, maxRedirects = 5, timeoutMs = 180000) {
  return new Promise((resolve, reject) => {
    if (maxRedirects < 0) return reject(new Error('Too many redirects'));
    const req = https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Bolt-Sync/1.0)',
        'Accept': '*/*'
      }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchWithHttps(res.headers.location, maxRedirects - 1, timeoutMs).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const chunks = [];
      res.on('data', chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
      res.on('end', () => {
        const fullBuffer = Buffer.concat(chunks);
        resolve(fullBuffer);
      });
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      reject(new Error(`Timeout after ${timeoutMs / 1000}s`));
    });
  });
}

async function syncFile(file, index, total) {
  const ts = Date.now();
  const rawUrl = `https://raw.githubusercontent.com/gundradvp/tejo-bharat-crm/${COMMIT_SHA}/${file}?t=${ts}`;
  const cdnUrl = `https://cdn.jsdelivr.net/gh/gundradvp/tejo-bharat-crm@${COMMIT_SHA}/${file}`;

  // Allow up to 3 minutes for large json files like national_portal_summary.json (72MB)
  const isLarge =
    file.endsWith('.json') &&
    (file.includes('national_portal') || file.includes('dcr_supply_chain') || file.includes('s_numbers'));
  const timeoutMs = isLarge ? 180000 : 30000;

  let content = null;
  try {
    content = await fetchWithHttps(rawUrl, 5, timeoutMs);
  } catch (e) {
    try {
      content = await fetchWithHttps(cdnUrl, 5, timeoutMs);
    } catch (e2) {}
  }

  if (content === null) {
    console.error(`❌ [${index}/${total}] Failed to fetch: ${file}`);
    return false;
  }

  const dir = path.dirname(file);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(file, content);
  console.log(`✅ [${index}/${total}] Updated ${file}`);
  return true;
}

async function run() {
  console.log(`🚀 Starting sync of all ${filesToSync.length} CRM files into Bolt...`);
  let successCount = 0;
  for (let i = 0; i < filesToSync.length; i++) {
    const ok = await syncFile(filesToSync[i], i + 1, filesToSync.length);
    if (ok) successCount++;
  }
  console.log(`\n🎉 DONE! ${successCount}/${filesToSync.length} files successfully updated inside Bolt!`);

  // Auto-install html2pdf.js if not yet present in Bolt
  try {
    req.resolve('html2pdf.js');
    console.log('✅ html2pdf.js dependency is verified.');
  } catch (err) {
    console.log('📦 Installing html2pdf.js in Bolt...');
    try {
      execSync('npm i html2pdf.js', { stdio: 'inherit' });
      console.log('✅ Installed html2pdf.js successfully!');
    } catch (e) {
      console.warn('⚠️ Please run "npm i html2pdf.js" manually if needed.');
    }
  }

  console.log(`👉 Run 'npm run dev' to restart your preview.`);
}

  await run();
})();
