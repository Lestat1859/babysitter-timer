import { deletionQuestion } from "./sessionSummary";
import React, {useState} from 'react';
import {Duration} from "date-fns";
import {calculateDurationBetweenTwoDates, hasWholeDays} from '../../utils/dates'
import {useNavigate, useParams} from "react-router-dom";
import { toast } from 'react-toastify';
import {useRecoilState} from "recoil";
import {
    addBabySittingToFireBase,
    updateBabySittingToFireBase,
    deleteBabySittingToFireBase
} from "../../services/BabySittingService";
import {babysittingState, authState} from '../../recoil/recoil_states'
import { IBabySitting } from "../../interfaces/IBabySitting";
import { fireBaseAnalytics } from "../../utils/firebase";
import { logEvent } from "firebase/analytics";
import { 
    DatePicker,
    TimePicker 
} from '@mui/x-date-pickers';
import { 
    Box, 
    Card, 
    CardContent, 
    Typography, 
    Stack, 
    Button, 
    Dialog, 
    DialogActions, 
    DialogContent, 
    DialogContentText, 
    DialogTitle, 
    CircularProgress,
    useTheme,
    Paper,
    alpha,
    Chip,
    IconButton,
    Tooltip,
} from '@mui/material';
import { 
    AccessTime as AccessTimeIcon, 
    CalendarMonth as CalendarMonthIcon,
    ArrowBack as ArrowBackIcon,
    Save as SaveIcon,
    Delete as DeleteIcon,
    HourglassTop as DurationIcon,
    ArrowRightAlt as ArrowRightIcon,
} from '@mui/icons-material';

function Babysitting() {
    const emptyDuration: Duration = { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };

    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [babySittings, setBabySittings] = useRecoilState(babysittingState);
    const [auth] = useRecoilState(authState);
    const navigate = useNavigate();
    const { idBabysitting } = useParams() || "";
    const theme = useTheme();
    const isEditMode = idBabysitting !== undefined;

    const session = babySittings.find(item => item.id === idBabysitting);
    const [arrivalDate, setArrivalDate] = useState(() => session?.arrivalDate ?? new Date(new Date().setSeconds(0, 0)));
    const [departureDate, setDepartureDate] = useState(session?.departureDate ?? arrivalDate);
    const [invalidFields, setInvalidFields] = useState<Record<string, boolean>>({});
    const dateError = Object.values(invalidFields).some(Boolean)
        ? "Complétez les dates et les horaires."
        : departureDate.getTime() - arrivalDate.getTime() >= 60_000 ? null : "Le départ doit être après l’arrivée d’au moins une minute. Pour une garde de nuit, sélectionnez le lendemain.";
    const duration = dateError ? emptyDuration : calculateDurationBetweenTwoDates(arrivalDate, departureDate);

    if (isEditMode && !session) {
        return <Card sx={{ p: 3 }}><h1>Garde introuvable</h1>
            <Button onClick={() => navigate("/", { replace: true })}>Retour à la liste</Button>
        </Card>;
    }

    function handleReturn() {
        logEvent(fireBaseAnalytics, "babysitting_button_back");
        navigate("/", { replace: true });
    }

    function handleSave(){
        logEvent(fireBaseAnalytics,"babysitting_button_save");

        // Prevent saving if there's a date error
        if (dateError) {
            toast.error(`Erreur : ${dateError}`);
            return;
        }

        setIsSaving(true);
        if (isEditMode){
            updateBabysitting();
        } else {
            addBabysitting();
        }
    }
    
    function handleDeleteClick(){
        setShowDeleteConfirm(true);
    }
    
    async function confirmDelete() {
        const idBabySittingToDelete = idBabysitting || "";
        logEvent(fireBaseAnalytics,"babysitting_button_delete");
        console.log('🔍 [DEBUG] confirmDelete dans Babysitting.tsx:', {
            idBabySittingToDelete,
            currentBabysittings: babySittings.length,
            message: 'Début de la suppression'
        });
        setIsDeleting(true);
        try {
            await deleteBabySittingToFireBase(idBabySittingToDelete, true);
            console.log('✅ [DEBUG] Suppression Firebase réussie');
            setBabySittings(babySittings.filter((babySitting) => babySitting.id !== idBabySittingToDelete));
            console.log('✅ [DEBUG] State local mis à jour');
            toast.success("Session supprimée avec succès !");
            navigate("/", { replace: true });
        } catch (error) {
            console.error("❌ [DEBUG] Erreur lors de la suppression:", error);
            toast.error("Erreur lors de la suppression de la session.");
            setShowDeleteConfirm(false);
        } finally {
            setIsDeleting(false);
        }
    }
    
    async function addBabysitting(){
        const babySitting: IBabySitting = {
            id: crypto.randomUUID(),
            arrivalDate: arrivalDate,
            departureDate: departureDate,
            duration: duration,
            userId: auth.uid,
            userEmail: auth.email
        }
        try {
            await addBabySittingToFireBase(babySitting, auth);
            setBabySittings([...babySittings, babySitting]);
            toast.success("Session ajoutée avec succès !");
            navigate("/", { replace: true });
        } catch (error) {
            console.error("Error adding babysitting:", error);
            toast.error("Erreur lors de l'ajout de la session.");
        } finally {
            setIsSaving(false);
        }
    }
    
    async function updateBabysitting(){
        const existingBabysitting = babySittings.find((babysitting) => babysitting.id === idBabysitting);
        const babySitting: IBabySitting = {
            id: idBabysitting || "",
            arrivalDate: arrivalDate,
            departureDate: departureDate,
            duration: duration,
            // Garder les informations utilisateur existantes ou utiliser les valeurs par défaut
            userId: existingBabysitting?.userId || auth.uid,
            userEmail: existingBabysitting?.userEmail || auth.email
        }
        let babySitingsUpdated: IBabySitting[] = babySittings.slice();
        const babysittingPosition: number = babySitingsUpdated.findIndex(
            (babysitting) => babysitting.id === idBabysitting
        );
        babySitingsUpdated[babysittingPosition] = babySitting;

        try {
            await updateBabySittingToFireBase(babySitting, auth);
            setBabySittings(babySitingsUpdated);
            toast.success("Session mise à jour avec succès !");
            navigate("/", { replace: true });
        } catch (error) {
            console.error("Error updating babysitting:", error);
            toast.error("Erreur lors de la mise à jour de la session.");
        } finally {
            setIsSaving(false);
        }
    }

    function changeField(field: string, current: Date, setDate: (value: Date) => void, time: boolean) {
        return (value: Date | null) => {
            const invalid = !value || !Number.isFinite(value.getTime());
            setInvalidFields(previous => ({ ...previous, [field]: invalid }));
            if (!value || invalid) return;
            const next = new Date(current);
            if (time) next.setHours(value.getHours(), value.getMinutes(), 0, 0);
            else next.setFullYear(value.getFullYear(), value.getMonth(), value.getDate());
            setDate(next);
        };
    }

    // Format hours and minutes for display
    const formatDuration = () => {
        const hours = duration.hours || 0;
        const minutes = duration.minutes || 0;
        
        return `${hours}h ${minutes}min`;
    };

    // Format date for display
    const formatDate = (date: Date) => {
        const options: Intl.DateTimeFormatOptions = { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'long',
            year: 'numeric' 
        };
        return date.toLocaleDateString('fr-FR', options);
    };

    // Format time for display
    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('fr-FR', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: false
        });
    };

    return(
        <Card 
            sx={{ 
                maxWidth: 800, 
                mx: 'auto', 
                mt: 3, 
                borderRadius: 3, 
                boxShadow: 3,
                overflow: 'visible'
            }}
        >
            {/* Header with title and back button */}
            <Box 
                sx={{ 
                    bgcolor: 'primary.main', 
                    color: 'white',
                    p: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderTopLeftRadius: 12,
                    borderTopRightRadius: 12,
                    position: 'sticky',
                    top: 0,
                    zIndex: 10,
                }}
            >
                <Typography variant="h5" component="h2" fontWeight="bold">
                    {isEditMode ? "Modification" : "Nouvelle"} présence
                </Typography>
                <Tooltip title="Retour">
                    <IconButton 
                        aria-label="retour"
                        onClick={handleReturn}
                        disabled={isSaving || isDeleting}
                        sx={{ color: 'white' }}
                    >
                        <ArrowBackIcon />
                    </IconButton>
                </Tooltip>
            </Box>

            <CardContent sx={{ p: 0 }}>
                {/* Duration Display */}
                <Box 
                    sx={{ 
                        p: 3,
                        textAlign: 'center',
                        borderBottom: 1,
                        borderColor: 'divider',
                        bgcolor: alpha(theme.palette.primary.main, 0.05),
                    }}
                >
                    <Chip
                        icon={<DurationIcon />}
                        label="Durée de la présence"
                        color="primary"
                        sx={{ mb: 1 }}
                    />
                    <Typography variant="h3" color="primary.main" fontWeight="bold">
                        {formatDuration()}
                    </Typography>
                    {hasWholeDays(duration) && (
                        <Typography color="warning.main">
                            Dates à vérifier. Seules les heures et minutes sont comptées.
                            Pour plusieurs jours, saisissez chaque garde séparément.
                        </Typography>
                    )}
                </Box>

                {/* Date and Time Inputs */}
                <Box sx={{ p: 3 }}>
                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={4}>
                        {/* Arrival Section */}
                        <Box sx={{ width: { xs: '100%', md: '50%' } }}>
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2,
                                    borderRadius: 2, 
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    height: '100%',
                                }}
                            >
                                <Typography variant="h6" color="primary" fontWeight="bold" gutterBottom>
                                    Arrivée
                                </Typography>
                                
                                <Box sx={{ mt: 2 }}>
                                    {/* Date input */}
                                    <Box sx={{ mb: 3 }}>
                                        <Typography variant="body2" component="label" color="text.secondary" gutterBottom>
                                            Date
                                        </Typography>
                                        <DatePicker
                                            value={arrivalDate}
                                            onChange={changeField("ArrivalDate", arrivalDate, setArrivalDate, false)}
                                            slotProps={{
                                                textField: {
                                                    fullWidth: true,
                                                    size: "small",
                                                    InputProps: {
                                                        startAdornment: (
                                                            <CalendarMonthIcon color="primary" sx={{ mr: 1 }} fontSize="small" />
                                                        )
                                                    }
                                                }
                                            }}
                                            format="dd/MM/yyyy"
                                        />
                                    </Box>
                                    
                                    {/* Time input */}
                                    <Box>
                                        <Typography variant="body2" component="label" color="text.secondary" gutterBottom>
                                            Heure
                                        </Typography>
                                        <TimePicker
                                            value={arrivalDate}
                                            onChange={changeField("ArrivalTime", arrivalDate, setArrivalDate, true)}
                                            ampm={false}
                                            minutesStep={5}
                                            slotProps={{
                                                textField: {
                                                    fullWidth: true,
                                                    size: "small",
                                                    InputProps: {
                                                        startAdornment: (
                                                            <AccessTimeIcon color="primary" sx={{ mr: 1 }} fontSize="small" />
                                                        )
                                                    },
                                                    error: false // Explicitly set error to false to prevent red border
                                                }
                                            }}
                                            format="HH:mm"
                                        />
                                    </Box>
                                </Box>
                            </Paper>
                        </Box>
                        
                        {/* Departure Section */}
                        <Box sx={{ width: { xs: '100%', md: '50%' } }}>
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 2,
                                    borderRadius: 2, 
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    height: '100%',
                                }}
                            >
                                <Typography variant="h6" color="primary" fontWeight="bold" gutterBottom>
                                    Départ
                                </Typography>
                                
                                <Box sx={{ mt: 2 }}>
                                    {/* Date input */}
                                    <Box sx={{ mb: 3 }}>
                                        <Typography variant="body2" component="label" color="text.secondary" gutterBottom>
                                            Date
                                        </Typography>
                                        <DatePicker
                                            value={departureDate}
                                            onChange={changeField("DepartureDate", departureDate, setDepartureDate, false)}
                                            minDate={arrivalDate}
                                            slotProps={{
                                                textField: {
                                                    fullWidth: true,
                                                    size: "small",
                                                    InputProps: {
                                                        startAdornment: (
                                                            <CalendarMonthIcon color="primary" sx={{ mr: 1 }} fontSize="small" />
                                                        )
                                                    }
                                                }
                                            }}
                                            format="dd/MM/yyyy"
                                        />
                                    </Box>
                                    
                                    {/* Time input */}
                                    <Box>
                                        <Typography variant="body2" component="label" color="text.secondary" gutterBottom>
                                            Heure
                                        </Typography>
                                        <TimePicker
                                            value={departureDate}
                                            onChange={changeField("DepartureTime", departureDate, setDepartureDate, true)}
                                            ampm={false}
                                            minutesStep={5}
                                            slotProps={{
                                                textField: {
                                                    fullWidth: true,
                                                    size: "small",
                                                    InputProps: {
                                                        startAdornment: (
                                                            <AccessTimeIcon color="primary" sx={{ mr: 1 }} fontSize="small" />
                                                        )
                                                    },
                                                    error: !!dateError,
                                                    helperText: dateError
                                                }
                                            }}
                                            format="HH:mm"
                                        />
                                    </Box>
                                </Box>
                            </Paper>
                        </Box>
                    </Stack>
                    
                    {/* Timeline summary */}
                    <Box 
                        sx={{ 
                            mt: 3, 
                            p: 2, 
                            borderRadius: 2,
                            bgcolor: alpha(theme.palette.primary.main, 0.05),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: { xs: 'column', sm: 'row' },
                            gap: { xs: 1, sm: 2 }
                        }}
                    >
                        <Typography variant="body2" color="text.secondary">
                            {formatDate(arrivalDate)}
                        </Typography>
                        <Typography 
                            variant="body1" 
                            color="primary" 
                            fontWeight="bold"
                            sx={{ 
                                display: 'inline-flex',
                                alignItems: 'center',
                                bgcolor: alpha(theme.palette.primary.main, 0.1),
                                px: 1,
                                py: 0.5,
                                borderRadius: 1,
                            }}
                        >
                            {formatTime(arrivalDate)}
                        </Typography>
                        <ArrowRightIcon color="action" />
                        <Typography 
                            variant="body1" 
                            color="primary" 
                            fontWeight="bold"
                            sx={{ 
                                display: 'inline-flex',
                                alignItems: 'center',
                                bgcolor: alpha(theme.palette.primary.main, 0.1),
                                px: 1,
                                py: 0.5,
                                borderRadius: 1,
                            }}
                        >
                            {formatTime(departureDate)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            {formatDate(departureDate)}
                        </Typography>
                    </Box>
                </Box>

                {/* Footer/Buttons */}
                <Box 
                    sx={{ 
                        p: 3, 
                        pt: 2,
                        borderTop: 1, 
                        borderColor: 'divider',
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexDirection: { xs: 'column', sm: 'row' },
                        gap: 2,
                        position: 'sticky',
                        bottom: 0,
                        zIndex: 9,
                        bgcolor: theme.palette.background.paper
                    }}
                >
                    {/* Delete Button */}
                    <Box sx={{ 
                        display: 'flex', 
                        alignItems: 'center',
                        width: { xs: '100%', sm: 'auto' }
                    }}>
                        {isEditMode && (
                            <Button
                                variant="outlined"
                                color="error"
                                onClick={handleDeleteClick}
                                disabled={isDeleting || isSaving}
                                startIcon={<DeleteIcon />}
                                fullWidth={true}
                                sx={{ 
                                    width: { xs: '100%', sm: 'auto' }
                                }}
                            >
                                Supprimer
                            </Button>
                        )}
                    </Box>
                    
                    {/* Save Button */}
                    <Box sx={{ 
                        ml: { xs: 0, sm: 'auto' },
                        width: { xs: '100%', sm: 'auto' }
                    }}>
                        <Button
                            variant="contained"
                            color="primary"
                            onClick={handleSave}
                            disabled={isSaving || isDeleting || !!dateError}
                            startIcon={isSaving ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                            size="large"
                            fullWidth={true}
                            sx={{ 
                                width: { xs: '100%', sm: 'auto' }
                            }}
                        >
                            {isEditMode ? "Mettre à jour" : "Enregistrer"}
                        </Button>
                    </Box>
                </Box>
            </CardContent>

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={showDeleteConfirm}
                onClose={() => !isDeleting && setShowDeleteConfirm(false)}
                aria-labelledby="alert-dialog-title"
                aria-describedby="alert-dialog-description"
            >
                <DialogTitle id="alert-dialog-title">
                    Confirmation de suppression
                </DialogTitle>
                <DialogContent>
                    <DialogContentText id="alert-dialog-description">
                        {session && deletionQuestion(session)}
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button 
                        onClick={() => setShowDeleteConfirm(false)} 
                        color="inherit"
                        disabled={isDeleting}
                    >
                        Annuler
                    </Button>
                    <Button 
                        onClick={confirmDelete} 
                        color="error" 
                        variant="contained"
                        disabled={isDeleting}
                        startIcon={isDeleting ? <CircularProgress size={20} color="inherit" /> : null}
                    >
                        Supprimer
                    </Button>
                </DialogActions>
            </Dialog>
        </Card>
    );
}

export default Babysitting;
