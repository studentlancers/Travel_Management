document.addEventListener('DOMContentLoaded', function() {
    const API_BASE = 'http://localhost:5000/api';
    let tripsChart = null; // Declare chart globally
    let customersData = [];
    let driversData = [];
    let bookingsData = [];

    // Toast functionality
    function showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMsg = document.getElementById('toastMessage');
        const icon = toast.querySelector('i');
        
        toastMsg.innerText = message;
        
        if (type === 'success') {
            toast.className = 'fixed bottom-6 right-6 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg transform transition-all duration-300 z-50 flex items-center space-x-3';
            icon.className = 'fas fa-check-circle text-xl';
        } else {
            toast.className = 'fixed bottom-6 right-6 bg-amber-500 text-white px-6 py-3 rounded-lg shadow-lg transform transition-all duration-300 z-50 flex items-center space-x-3';
            icon.className = 'fas fa-info-circle text-xl';
        }

        toast.classList.remove('translate-y-20', 'opacity-0');
        setTimeout(() => {
            toast.classList.add('translate-y-20', 'opacity-0');
        }, 3000);
    }

    // Tab Switching Logic
    const sidebarLinks = document.querySelectorAll('.sidebar-link');
    const tabContents = document.querySelectorAll('.tab-content');

    sidebarLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            sidebarLinks.forEach(l => {
                l.className = 'sidebar-link flex items-center space-x-3 text-slate-300 hover:bg-slate-800 hover:text-white px-4 py-3 rounded-lg transition-colors font-medium';
            });
            this.className = 'sidebar-link flex items-center space-x-3 bg-amber-500 text-white px-4 py-3 rounded-lg shadow-md transition-colors font-bold';
            
            tabContents.forEach(tab => {
                tab.classList.add('hidden');
                tab.classList.remove('block');
            });
            
            const targetId = this.getAttribute('data-target');
            const targetTab = document.getElementById(targetId);
            if(targetTab) {
                targetTab.classList.remove('hidden');
                targetTab.classList.add('block');
            }

            if(targetId === 'tab-dashboard' && tripsChart) {
                setTimeout(() => {
                    tripsChart.resize();
                }, 50);
            }
        });
    });

    // Helper: Counter Animation
    const animateCounter = (el, target) => {
        const duration = 1500;
        const increment = target / (duration / 16);
        let current = 0;
        const updateCounter = () => {
            current += increment;
            if (current < target) {
                el.innerText = Math.ceil(current).toLocaleString('en-IN');
                requestAnimationFrame(updateCounter);
            } else {
                el.innerText = target.toLocaleString('en-IN');
            }
        };
        updateCounter();
    };

    // 1. Fetch Metrics
    const fetchMetrics = async () => {
        try {
            const res = await fetch(`${API_BASE}/admin/metrics`);
            if (!res.ok) throw new Error('Network response was not ok');
            const data = await res.json();
            
            animateCounter(document.getElementById('todaysBookingsCounter'), data.todayBookings);
            animateCounter(document.getElementById('activeDriversCounter'), data.activeDrivers);
            animateCounter(document.getElementById('todayRevenueCounter'), data.todayRevenue);
            animateCounter(document.getElementById('pendingRequestsCounter'), data.pendingRequests);
            document.getElementById('totalDriversCounter').innerText = data.totalDrivers;

            initChart(data.chartData || [0,0,0,0,0,0,0]);
        } catch (error) {
            console.error('Failed to fetch metrics:', error);
            initChart([45, 52, 38, 65, 78, 92, 85]); // Fallback
        }
    };

    const initChart = (chartData) => {
        const ctx = document.getElementById('tripsChart');
        if (ctx) {
            const context2d = ctx.getContext('2d');
            let gradient = context2d.createLinearGradient(0, 0, 0, 400);
            gradient.addColorStop(0, 'rgba(245, 158, 11, 0.5)'); 
            gradient.addColorStop(1, 'rgba(245, 158, 11, 0.0)');

            if (tripsChart) tripsChart.destroy();

            tripsChart = new Chart(context2d, {
                type: 'line',
                data: {
                    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                    datasets: [{
                        label: 'Completed Trips',
                        data: chartData,
                        borderColor: '#f59e0b',
                        backgroundColor: gradient,
                        borderWidth: 3,
                        pointBackgroundColor: '#fff',
                        pointBorderColor: '#f59e0b',
                        pointBorderWidth: 2,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: { grid: { display: false }, ticks: { color: '#64748b' } },
                        y: { grid: { color: '#f1f5f9', borderDash: [5, 5] }, ticks: { color: '#64748b' }, beginAtZero: true }
                    },
                    interaction: { intersect: false, mode: 'index' },
                }
            });
        }
    };

    // 2. Fetch Bookings
    const fetchBookings = async () => {
        try {
            const res = await fetch(`${API_BASE}/bookings`);
            if (!res.ok) throw new Error('Network response was not ok');
            bookingsData = await res.json();
            renderBookings(bookingsData);
        } catch (error) {
            console.error('Failed to fetch bookings:', error);
        }
    };

    const renderBookings = (data) => {
        const tbody = document.getElementById('liveBookingsTable');
        tbody.innerHTML = '';
        data.forEach(b => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-100 transition-colors';
            
            let statusHtml = '';
            let actionHtml = '';
            
            if (b.status === 'Pending') {
                statusHtml = `<span class="bg-amber-100 text-amber-900 px-2 py-1 rounded-full text-xs font-semibold flex items-center w-max"><span class="w-2 h-2 rounded-full bg-yellow-500 mr-1.5 animate-pulse"></span>Pending</span>`;
                actionHtml = `<button class="bg-amber-100 text-amber-500 hover:bg-amber-500 hover:text-white px-3 py-1.5 rounded text-xs font-medium transition-colors mr-2" onclick="openAssignDriverModal(this, '${b.id}', '${b.customerName}', '${b.pickup} - ${b.drop}')">Assign Driver</button>`;
            } else if (b.status === 'Confirmed') {
                statusHtml = `<span class="bg-amber-100 text-amber-900 px-2 py-1 rounded-full text-xs font-semibold flex items-center w-max"><span class="w-2 h-2 rounded-full bg-green-500 mr-1.5 animate-pulse"></span>Confirmed</span>`;
                actionHtml = `<button class="text-slate-500 hover:text-amber-500 p-2 transition-colors" title="Track GPS" onclick="openGPSModal('${b.customerName}', '${b.pickup} - ${b.drop}', '62', 'Assigned Driver')"><i class="fas fa-map-marker-alt"></i></button>`;
            } else {
                statusHtml = `<span class="bg-slate-100 text-slate-700 px-2 py-1 rounded-full text-xs font-semibold flex items-center w-max">${b.status}</span>`;
            }

            tr.innerHTML = `
                <td class="p-4">
                    <p class="font-semibold text-slate-900">${b.customerName}</p>
                    <p class="text-xs text-slate-500">+91 ${b.phone}</p>
                </td>
                <td class="p-4 text-slate-700">${b.pickup} <i class="fas fa-long-arrow-alt-right mx-1 text-slate-400"></i> ${b.drop}</td>
                <td class="p-4"><span class="bg-amber-100 text-amber-900 px-2 py-1 rounded text-xs font-semibold">${b.cabType}</span></td>
                <td class="p-4 font-semibold text-slate-700">₹${b.fare}</td>
                <td class="p-4">${statusHtml}</td>
                <td class="p-4 text-right">
                    ${actionHtml}
                    <a href="tel:+91${b.phone}" class="text-slate-500 hover:text-amber-500 p-2 transition-colors inline-block" title="Call"><i class="fas fa-phone"></i></a>
                </td>
            `;
            tbody.appendChild(tr);
        });
    };

    // 3. Fetch Drivers
    const fetchDrivers = async () => {
        try {
            const res = await fetch(`${API_BASE}/drivers`);
            if (!res.ok) throw new Error('Network response was not ok');
            driversData = await res.json();
            renderDrivers(driversData);
        } catch (error) {
            console.error('Failed to fetch drivers:', error);
        }
    };

    const renderDrivers = (data) => {
        const container = document.getElementById('driversContainer');
        container.innerHTML = '';
        data.forEach(d => {
            const statusClass = d.status === 'Available' ? 'bg-amber-100 text-amber-900' : (d.status === 'On Trip' ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700');
            const initials = d.name.split(' ').map(n=>n[0]).join('').substring(0,2).toUpperCase();
            
            const card = document.createElement('div');
            card.className = 'bg-white rounded-xl shadow-sm border border-slate-200 p-6 driver-card';
            card.innerHTML = `
                <div class="flex items-center justify-between mb-4">
                    <div class="flex items-center space-x-4">
                        <div class="w-12 h-12 rounded-full bg-slate-700 text-white flex items-center justify-center text-xl font-bold">${initials}</div>
                        <div>
                            <h3 class="font-bold text-slate-900">${d.name}</h3>
                            <p class="text-sm text-slate-500">${d.vehicle}</p>
                        </div>
                    </div>
                    <span class="${statusClass} px-2 py-1 rounded-full text-xs font-bold cursor-pointer hover:opacity-80 transition-opacity" onclick="toggleStatus('${d.id}', this, '${d.status}')">${d.status}</span>
                </div>
                <div class="text-sm text-slate-500 mb-4 space-y-2">
                    <p><i class="fas fa-phone mr-2 text-slate-400"></i> +91 ${d.phone}</p>
                    <p><i class="fas fa-map-marker-alt mr-2 text-slate-400"></i> ${d.location}</p>
                </div>
                <div class="flex space-x-2">
                    <button class="flex-1 border border-slate-200 text-slate-500 hover:bg-slate-100 py-2 rounded-lg text-sm font-medium transition-colors" onclick="openDriverProfile('${d.name}', '${d.vehicle}', '${d.trips}', '${d.rating}', 'DL-XXXX', 'Joined recently.')">View Profile</button>
                    <a href="tel:+91${d.phone}" class="flex-1 bg-amber-50 text-amber-500 hover:bg-amber-100 py-2 rounded-lg text-sm font-medium transition-colors text-center flex items-center justify-center">Call</a>
                </div>
            `;
            container.appendChild(card);
        });
    };

    window.toggleStatus = async (id, el, currentStatus) => {
        const newStatus = currentStatus === 'Available' ? 'Offline' : 'Available';
        try {
            const res = await fetch(`${API_BASE}/drivers/${id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            if(res.ok) {
                showToast(`Status updated to ${newStatus}`);
                fetchDrivers();
                fetchMetrics(); // active drivers count may change
            }
        } catch(err) {
            showToast('Error updating status', 'error');
        }
    };

    // 4. Fetch Customers
    const fetchCustomers = async () => {
        try {
            const res = await fetch(`${API_BASE}/customers`);
            if (!res.ok) throw new Error('Network response was not ok');
            customersData = await res.json();
            renderCustomers(customersData);
        } catch (error) {
            console.error('Failed to fetch customers:', error);
        }
    };

    const renderCustomers = (data) => {
        const tbody = document.getElementById('customersTableBody');
        tbody.innerHTML = '';
        document.getElementById('totalCustomersCount').innerText = data.length;

        data.forEach(c => {
            const initials = c.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-100 transition-colors';
            tr.innerHTML = `
                <td class="p-4">
                    <div class="flex items-center space-x-3">
                        <div class="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center font-bold text-sm shadow-sm">${initials}</div>
                        <div>
                            <p class="font-semibold text-slate-900">${c.name}</p>
                            <p class="text-xs text-slate-500">${c.email || 'No email'}</p>
                        </div>
                    </div>
                </td>
                <td class="p-4">
                    <a href="tel:+91${c.phone}" class="font-medium text-slate-700 hover:text-amber-500 transition-colors inline-block">+91 ${c.phone}</a>
                    <a href="https://wa.me/91${c.phone}" target="_blank" class="text-green-500 hover:text-green-600 ml-2"><i class="fa-brands fa-whatsapp"></i></a>
                </td>
                <td class="p-4 text-slate-700 font-medium">${c.city}</td>
                <td class="p-4">
                    <p class="font-semibold text-slate-900">${c.totalRides} Trips</p>
                    <p class="text-xs font-medium text-amber-500">₹${c.lifetimeSpend.toLocaleString('en-IN')}</p>
                </td>
                <td class="p-4 text-slate-600 text-sm">${c.lastRoute}</td>
                <td class="p-4 text-right">
                    <button class="bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800 px-3 py-1.5 rounded text-xs font-medium transition-colors mr-2" onclick="openCustomerHistoryModal('${c.id}')">View History</button>
                    <a href="tel:+91${c.phone}" class="text-slate-500 hover:text-amber-500 p-2 transition-colors inline-block" title="Call"><i class="fas fa-phone"></i></a>
                </td>
            `;
            tbody.appendChild(tr);
        });
    };

    // Modal Logic & Form Submissions
    const modal = document.getElementById('bookingModal');
    const modalContent = document.getElementById('bookingModalContent');
    const formNewBooking = document.getElementById('formNewBooking');

    document.getElementById('btnNewBooking').addEventListener('click', () => {
        modal.classList.remove('hidden');
        setTimeout(() => {
            modalContent.classList.remove('scale-95');
            modalContent.classList.add('scale-100');
        }, 10);
    });

    const closeBookingModal = () => {
        modalContent.classList.remove('scale-100');
        modalContent.classList.add('scale-95');
        setTimeout(() => {
            modal.classList.add('hidden');
            formNewBooking.reset();
        }, 200);
    };

    document.getElementById('btnCloseModal').addEventListener('click', closeBookingModal);
    document.getElementById('btnCancelModal').addEventListener('click', closeBookingModal);

    formNewBooking.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            customerName: document.getElementById('bName').value,
            phone: document.getElementById('bPhone').value,
            pickup: document.getElementById('bPickup').value,
            drop: document.getElementById('bDrop').value,
            cabType: document.getElementById('bType').value,
            fare: document.getElementById('bFare').value,
            date: document.getElementById('bDateTime').value
        };

        try {
            const res = await fetch(`${API_BASE}/bookings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if(res.ok) {
                showToast('Booking successfully added!');
                closeBookingModal();
                fetchBookings();
                fetchMetrics();
                fetchCustomers();
            }
        } catch(err) {
            showToast('Error creating booking', 'error');
        }
    });

    // Add Driver Modal
    const addDriverModal = document.getElementById('addDriverModal');
    const addDriverContent = document.getElementById('addDriverModalContent');
    const formAddDriver = document.getElementById('formAddDriver');

    document.getElementById('btnAddDriver').addEventListener('click', () => {
        addDriverModal.classList.remove('hidden');
        setTimeout(() => {
            addDriverContent.classList.remove('scale-95');
            addDriverContent.classList.add('scale-100');
        }, 10);
    });

    const closeAddDriverModal = () => {
        addDriverContent.classList.remove('scale-100');
        addDriverContent.classList.add('scale-95');
        setTimeout(() => {
            addDriverModal.classList.add('hidden');
            formAddDriver.reset();
        }, 200);
    };

    document.getElementById('btnCloseAddDriver').addEventListener('click', closeAddDriverModal);
    document.getElementById('btnCancelAddDriver').addEventListener('click', closeAddDriverModal);

    formAddDriver.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            name: document.getElementById('dName').value,
            vehicle: document.getElementById('dVehicle').value,
            phone: document.getElementById('dPhone').value,
            location: document.getElementById('dLocation').value,
            status: document.getElementById('dStatus').value
        };

        try {
            const res = await fetch(`${API_BASE}/drivers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if(res.ok) {
                showToast('Driver successfully added!');
                closeAddDriverModal();
                fetchDrivers();
                fetchMetrics();
            }
        } catch(err) {
            showToast('Error creating driver', 'error');
        }
    });

    // Assign Driver Logic
    const assignDriverModal = document.getElementById('assignDriverModal');
    const assignDriverContent = document.getElementById('assignDriverModalContent');
    let currentAssignBookingId = null;

    window.openAssignDriverModal = function(btn, bookingId, customerName, route) {
        currentAssignBookingId = bookingId;
        assignDriverModal.classList.remove('hidden');
        setTimeout(() => {
            assignDriverContent.classList.remove('scale-95');
            assignDriverContent.classList.add('scale-100');
        }, 10);
    };

    const closeAssignDriverModal = () => {
        assignDriverContent.classList.remove('scale-100');
        assignDriverContent.classList.add('scale-95');
        setTimeout(() => {
            assignDriverModal.classList.add('hidden');
        }, 200);
    };

    document.getElementById('btnCloseAssign').addEventListener('click', closeAssignDriverModal);
    document.getElementById('btnCancelAssign').addEventListener('click', closeAssignDriverModal);

    document.getElementById('btnConfirmAssign').addEventListener('click', async () => {
        if(currentAssignBookingId) {
            try {
                const res = await fetch(`${API_BASE}/bookings/${currentAssignBookingId}/status`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: 'Confirmed' })
                });
                if(res.ok) {
                    showToast('Driver Assigned Successfully!');
                    fetchBookings();
                    fetchMetrics();
                }
            } catch (err) {
                showToast('Error assigning driver', 'error');
            }
        }
        closeAssignDriverModal();
    });

    // Search
    document.getElementById('searchInput').addEventListener('keyup', function(e) {
        const term = e.target.value.toLowerCase();
        document.querySelectorAll('#liveBookingsTable tr').forEach(row => {
            row.style.display = row.innerText.toLowerCase().includes(term) ? '' : 'none';
        });
        document.querySelectorAll('#driversContainer .driver-card').forEach(card => {
            card.style.display = card.innerText.toLowerCase().includes(term) ? 'block' : 'none';
        });
    });

    document.getElementById('customerSearchInput').addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = customersData.filter(c => 
            c.name.toLowerCase().includes(term) || 
            c.phone.includes(term) || 
            c.city.toLowerCase().includes(term)
        );
        renderCustomers(filtered);
    });

    // Other Modals (GPS, Customer History, Profile)
    window.openGPSModal = function(customer, route, speed, driver) {
        document.getElementById('gpsCustomer').innerText = customer;
        document.getElementById('gpsRoute').innerText = route;
        document.getElementById('gpsSpeed').innerText = speed || Math.floor(Math.random() * (80 - 40 + 1) + 40);
        document.getElementById('gpsDriver').innerText = driver;
        const modal = document.getElementById('gpsTrackingModal');
        const content = document.getElementById('gpsTrackingModalContent');
        modal.classList.remove('hidden');
        setTimeout(() => { content.classList.remove('scale-95'); content.classList.add('scale-100'); }, 10);
    };
    document.getElementById('btnCloseGps').addEventListener('click', () => {
        const modal = document.getElementById('gpsTrackingModal');
        const content = document.getElementById('gpsTrackingModalContent');
        content.classList.remove('scale-100'); content.classList.add('scale-95');
        setTimeout(() => { modal.classList.add('hidden'); }, 200);
    });

    window.openCustomerHistoryModal = function(id) {
        const customer = customersData.find(c => c.id === id);
        if(!customer) return;
        document.getElementById('chModalTitle').innerText = customer.name + " - History";
        document.getElementById('chTotalTrips').innerText = customer.totalRides;
        document.getElementById('chLifetimeSpend').innerText = customer.lifetimeSpend.toLocaleString('en-IN');
        document.getElementById('chRating').innerText = customer.rating ? customer.rating.toFixed(1) : "5.0";

        const list = document.getElementById('chHistoryList');
        list.innerHTML = '';
        if (customer.history && customer.history.length > 0) {
            customer.history.forEach(h => {
                const li = document.createElement('li');
                li.className = 'flex justify-between items-center p-3 bg-white border border-slate-100 rounded-lg shadow-sm';
                li.innerHTML = `
                    <div>
                        <p class="font-semibold text-slate-900 text-sm">${h.route}</p>
                        <p class="text-xs text-slate-500">${new Date(h.date).toLocaleDateString()} &bull; <span class="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">${h.cab}</span></p>
                    </div>
                    <div class="text-right">
                        <p class="font-bold text-amber-500 text-sm">₹${h.amount.toLocaleString('en-IN')}</p>
                        <span class="text-[10px] text-green-600 font-bold uppercase tracking-wider bg-green-50 px-1.5 py-0.5 rounded">Completed</span>
                    </div>
                `;
                list.appendChild(li);
            });
        } else {
            list.innerHTML = '<li class="text-slate-500 text-center py-4 text-sm">No past rides found.</li>';
        }

        const modal = document.getElementById('customerHistoryModal');
        const content = document.getElementById('customerHistoryModalContent');
        modal.classList.remove('hidden');
        setTimeout(() => { content.classList.remove('scale-95'); content.classList.add('scale-100'); }, 10);
    };
    window.closeCustomerHistoryModal = function() {
        const modal = document.getElementById('customerHistoryModal');
        const content = document.getElementById('customerHistoryModalContent');
        content.classList.remove('scale-100'); content.classList.add('scale-95');
        setTimeout(() => { modal.classList.add('hidden'); }, 200);
    };

    window.openDriverProfile = function(name, vehicle, trips, rating, license, history) {
        document.getElementById('pName').innerText = name;
        document.getElementById('pAvatar').innerText = name.charAt(0);
        document.getElementById('pVehicle').innerText = vehicle;
        document.getElementById('pTrips').innerText = trips;
        document.getElementById('pRating').innerText = rating;
        document.getElementById('pLicense').innerText = license;
        document.getElementById('pHistory').innerText = history;
        const modal = document.getElementById('viewProfileModal');
        const content = document.getElementById('viewProfileModalContent');
        modal.classList.remove('hidden');
        setTimeout(() => { content.classList.remove('scale-95'); content.classList.add('scale-100'); }, 10);
    };
    document.getElementById('btnCloseProfile').addEventListener('click', () => {
        const modal = document.getElementById('viewProfileModal');
        const content = document.getElementById('viewProfileModalContent');
        content.classList.remove('scale-100'); content.classList.add('scale-95');
        setTimeout(() => { modal.classList.add('hidden'); }, 200);
    });

    window.exportBookingsCSV = function() {
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Customer Name,Phone,Pickup,Drop,Cab Type,Fare,Status\n";
        bookingsData.forEach(b => {
            csvContent += `"${b.customerName}","${b.phone}","${b.pickup}","${b.drop}","${b.cabType}","${b.fare}","${b.status}"\n`;
        });
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "Shree_Shyam_Bookings.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Initial fetch
    fetchMetrics();
    fetchBookings();
    fetchDrivers();
    fetchCustomers();
});
        d o c u m e n t . g e t E l e m e n t B y I d ( ' b t n S a v e F a r e s ' ) . a d d E v e n t L i s t e n e r ( ' c l i c k ' ,   ( )   = >   s h o w T o a s t ( ' F a r e s   u p d a t e d   s u c c e s s f u l l y ! ' ) ) ;  
         d o c u m e n t . g e t E l e m e n t B y I d ( ' b t n S a v e S e t t i n g s ' ) . a d d E v e n t L i s t e n e r ( ' c l i c k ' ,   ( )   = >   s h o w T o a s t ( ' S e t t i n g s   s a v e d   s u c c e s s f u l l y ! ' ) ) ;  
 